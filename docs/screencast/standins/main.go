// Command standins is a SIMULATED Secure Enclave and YubiKey, for recording the
// terminal demos of sopsy-cli.dev without a person. It is not a security tool:
// private keys are plain files under $STANDIN_STATE.
//
// What it prints on the terminal is what the real plugins print. A touch and
// the Touch ID dialog, which are not in the terminal, are not waited for.
//
// Installed as age-plugin-se, age-plugin-yubikey and ykman, it answers the
// calls sopsy, sops and the demo make. Keys are real hybrid ML-KEM-768 + P-256 keys, so
// age-plugin-tagpq encrypts to them and sops decrypts with them for real.
package main

import (
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"filippo.io/age"
	"filippo.io/age/plugin"
	"filippo.io/hpke"
	"golang.org/x/term"
)

const (
	// The versions the stand-ins claim to be.
	enclaveVersion = "v0.3.0"
	yubikeyVersion = "0.6.0"
	// A made-up serial number, never a real YubiKey's.
	serial = 12345678
	// What `ykman list` and `ykman info` print for a YubiKey 5C NFC, as ykman
	// 6 writes it. https://github.com/Yubico/yubikey-manager
	ykmanList = "YubiKey 5C NFC (5.4.3) [OTP+FIDO+CCID] Serial: 12345678"
	ykmanInfo = `Device type:            YubiKey 5C NFC  
Serial number:          12345678        
Firmware version:       5.4.3           
Form factor:            Keychain (USB-C)
Enabled USB interfaces: OTP, FIDO, CCID 
NFC transport is enabled

APPLICATIONS            USB     NFC    
Yubico OTP              Enabled Enabled
FIDO U2F                Enabled Enabled
FIDO2                   Enabled Enabled
OATH                    Enabled Enabled
PIV                     Enabled Enabled
OpenPGP                 Enabled Enabled
YubiHSM Auth            Enabled Enabled`
	// Bytes of an ML-KEM-768 encapsulation key, before the P-256 point.
	mlkemKeySize = 1184
	stanzaType   = "mlkem768p256tagv2"
)

func main() {
	name := filepath.Base(os.Args[0])
	args := os.Args[1:]
	var err error
	switch {
	case len(args) == 1 && strings.HasPrefix(args[0], "--age-plugin="):
		os.Exit(runPlugin(name, args[0]))
	case name == "age-plugin-se":
		err = enclave(args)
	case name == "age-plugin-yubikey":
		err = yubikey(args)
	case name == "ykman" && len(args) == 1 && args[0] == "--version":
		fmt.Println("YubiKey Manager (ykman) version: 6.0.0-beta.0")
	case name == "ykman" && strings.Join(args, " ") == "list":
		fmt.Println(ykmanList)
	case name == "ykman" && strings.Join(args, " ") == "info":
		fmt.Println(ykmanInfo)
	case name == "ykman" && strings.Join(args, " ") == "list --serials":
		fmt.Println(serial)
	default:
		err = fmt.Errorf("the simulation does not do: %s %s", name, strings.Join(args, " "))
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, name+": "+err.Error())
		os.Exit(1)
	}
}

func statePath(file string) (string, error) {
	dir := os.Getenv("STANDIN_STATE")
	if dir == "" {
		return "", errors.New("STANDIN_STATE is not set")
	}
	return filepath.Join(dir, file), nil
}

func newKey(file string) (public []byte, err error) {
	key, err := hpke.MLKEM768P256().GenerateKey()
	if err != nil {
		return nil, err
	}
	private, err := key.Bytes()
	if err != nil {
		return nil, err
	}
	path, err := statePath(file)
	if err != nil {
		return nil, err
	}
	return key.PublicKey().Bytes(), os.WriteFile(path, private, 0o600)
}

func loadKey(file string) (hpke.PrivateKey, error) {
	path, err := statePath(file)
	if err != nil {
		return nil, err
	}
	private, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	return hpke.MLKEM768P256().NewPrivateKey(private)
}

// ----- Secure Enclave ------------------------------------------------------

func enclave(args []string) error {
	if len(args) == 1 && args[0] == "--version" {
		fmt.Println(enclaveVersion)
		return nil
	}
	if len(args) == 0 || args[0] != "keygen" {
		return errors.New("the simulation only does keygen")
	}
	flags := flag.NewFlagSet("keygen", flag.ContinueOnError)
	postQuantum := flags.Bool("pq", false, "")
	accessControl := flags.String("access-control", "any-biometry-or-passcode", "")
	if err := flags.Parse(args[1:]); err != nil {
		return err
	}
	if !*postQuantum {
		return errors.New("the simulation makes post-quantum keys only")
	}
	id := make([]byte, 32)
	// The handle names the key file: it holds a digest of a fresh public key.
	public, err := newKey("se-new")
	if err != nil {
		return err
	}
	digest := sha256.Sum256(public)
	copy(id, digest[:])
	from, err := statePath("se-new")
	if err != nil {
		return err
	}
	to, err := statePath("se-" + hex.EncodeToString(id))
	if err != nil {
		return err
	}
	if err := os.Rename(from, to); err != nil {
		return err
	}
	recipient := plugin.EncodeRecipient("tagpq", public)
	fmt.Printf("# created: %s\n# access control: %s\n# public key (post-quantum): %s\n%s\n",
		time.Now().UTC().Format(time.RFC3339), *accessControl, recipient,
		plugin.EncodeIdentity("se", id))
	return nil
}

// ----- YubiKey -------------------------------------------------------------

type slot struct {
	number           int
	name, pin, touch string
}

func yubikey(args []string) error {
	if len(args) == 1 && args[0] == "--version" {
		fmt.Println("age-plugin-yubikey " + yubikeyVersion)
		return nil
	}
	flags := flag.NewFlagSet("age-plugin-yubikey", flag.ContinueOnError)
	generate := flags.Bool("generate", false, "")
	identity := flags.Bool("identity", false, "")
	list := flags.Bool("list", false, "")
	listAll := flags.Bool("list-all", false, "")
	number := flags.Int("slot", 0, "")
	name := flags.String("name", "age identity", "")
	pin := flags.String("pin-policy", "once", "")
	touch := flags.String("touch-policy", "cached", "")
	kind := flags.String("type", "tagpq", "")
	flags.Uint("serial", serial, "")
	if err := flags.Parse(args); err != nil {
		return err
	}
	switch {
	case *generate:
		if *kind != "tagpq" || *number < 1 || *number > 20 {
			return errors.New("the simulation needs --type=tagpq and --slot=1..20")
		}
		file := slotFile(*number)
		if path, err := statePath(file); err != nil {
			return err
		} else if _, err := os.Stat(path); err == nil {
			return fmt.Errorf("slot %d is not empty", *number)
		}
		// What age-plugin-yubikey 0.6.0 says while it makes a post-quantum
		// key: it needs the PIN, and no touch.
		// https://github.com/str4d/age-plugin-yubikey/blob/v0.6.0/src/builder.rs
		fmt.Fprintln(os.Stderr, "🎲 Generating key...")
		if err := askPIN("\nEnter PIN for YubiKey with serial " + strconv.Itoa(serial) + " (default is 123456)"); err != nil {
			return err
		}
		if _, err := newKey(file); err != nil {
			return err
		}
		fmt.Fprintln(os.Stderr, "\n🔏 Generating certificate...")
		meta := strings.Join([]string{*name, *pin, *touch}, "\n")
		path, err := statePath(file + ".meta")
		if err != nil {
			return err
		}
		if err := os.WriteFile(path, []byte(meta), 0o600); err != nil {
			return err
		}
		return printSlot(slot{*number, *name, *pin, *touch}, true)
	case *identity:
		s, err := readSlot(*number)
		if err != nil {
			return err
		}
		return printSlot(s, true)
	case *list, *listAll:
		for n := 1; n <= 20; n++ {
			s, err := readSlot(n)
			if errors.Is(err, os.ErrNotExist) {
				continue
			}
			if err != nil {
				return err
			}
			if err := printSlot(s, false); err != nil {
				return err
			}
		}
		return nil
	}
	return errors.New("the simulation does not do that")
}

func slotFile(number int) string { return "slot-" + strconv.Itoa(number) }

func readSlot(number int) (slot, error) {
	path, err := statePath(slotFile(number) + ".meta")
	if err != nil {
		return slot{}, err
	}
	meta, err := os.ReadFile(path)
	if err != nil {
		return slot{}, err
	}
	fields := strings.SplitN(string(meta), "\n", 3)
	if len(fields) != 3 {
		return slot{}, errors.New("damaged slot")
	}
	return slot{number, fields[0], fields[1], fields[2]}, nil
}

// printSlot writes the block `--list` and `--identity` print. The handle is laid
// out as the plugin's, which sopsy reads: serial, slot, 2, the digest of the
// hybrid key and the start of the digest of its P-256 point.
func printSlot(s slot, withIdentity bool) error {
	key, err := loadKey(slotFile(s.number))
	if err != nil {
		return err
	}
	public := key.PublicKey().Bytes()
	whole, point := sha256.Sum256(public), sha256.Sum256(public[mlkemKeySize:])
	handle := binary.LittleEndian.AppendUint32(nil, serial)
	handle = append(handle, byte(s.number), 2)
	handle = append(append(handle, whole[:]...), point[:4]...)
	recipient := plugin.EncodeRecipient("tagpq", public)
	title := func(v string) string { return strings.ToUpper(v[:1]) + v[1:] }
	fmt.Printf("#       Serial: %d, Slot: %d\n#         Name: %s\n#      Created: %s\n",
		serial, s.number, s.name, time.Now().UTC().Format(time.RFC1123Z))
	fmt.Printf("#   PIN policy: %s\n# Touch policy: %s\n", title(s.pin), title(s.touch))
	if withIdentity {
		fmt.Printf("#    Recipient: %s\n%s\n", recipient, plugin.EncodeIdentity("yubikey", handle))
	} else {
		fmt.Println(recipient)
	}
	return nil
}

// askPIN prompts on the terminal and reads what is typed without echo, then
// shows "[hidden]", as the plugin does. Any PIN is taken.
func askPIN(prompt string) error {
	tty, err := os.OpenFile("/dev/tty", os.O_RDWR, 0)
	if err != nil {
		return err
	}
	defer tty.Close()
	fmt.Fprint(tty, prompt+": ")
	if _, err := term.ReadPassword(int(tty.Fd())); err != nil {
		return err
	}
	fmt.Fprintln(tty, "[hidden]")
	return nil
}

// ----- Decryption, over the age plugin protocol ----------------------------

type identity struct {
	key hpke.PrivateKey
	// Asks for the PIN first, through age, when the key's policy wants one.
	askPIN func() error
}

func (i identity) Unwrap(stanzas []*age.Stanza) ([]byte, error) {
	for _, s := range stanzas {
		if s.Type != stanzaType || len(s.Args) != 2 {
			continue
		}
		enc, err := base64.RawStdEncoding.DecodeString(s.Args[1])
		if err != nil {
			return nil, err
		}
		recipient, err := hpke.NewRecipient(enc, i.key, hpke.HKDFSHA256(), hpke.ChaCha20Poly1305(),
			[]byte("age-encryption.org/"+stanzaType))
		if err != nil {
			continue
		}
		if i.askPIN != nil {
			if err := i.askPIN(); err != nil {
				return nil, err
			}
		}
		// The real YubiKey now waits, silently, for a touch.
		if fileKey, err := recipient.Open(nil, s.Body); err == nil {
			return fileKey, nil
		}
	}
	return nil, age.ErrIncorrectIdentity
}

func runPlugin(name, stateMachine string) int {
	kind := strings.TrimPrefix(name, "age-plugin-")
	p, err := plugin.New(kind)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		return 1
	}
	p.HandleIdentity(func(data []byte) (age.Identity, error) {
		file := "se-" + hex.EncodeToString(data)
		if kind == "yubikey" {
			if len(data) < 5 {
				return nil, errors.New("not a simulated YubiKey handle")
			}
			file = slotFile(int(data[4]))
		}
		key, err := loadKey(file)
		if err != nil {
			return nil, err
		}
		found := identity{key: key}
		if kind == "yubikey" {
			s, err := readSlot(int(data[4]))
			if err != nil {
				return nil, err
			}
			if s.pin != "never" {
				found.askPIN = func() error {
					_, err := p.RequestValue("Enter PIN for YubiKey with serial "+strconv.Itoa(serial), true)
					return err
				}
			}
		}
		return found, nil
	})
	flags := flag.NewFlagSet(name, flag.ContinueOnError)
	flags.SetOutput(io.Discard)
	p.RegisterFlags(flags)
	if err := flags.Parse([]string{stateMachine}); err != nil {
		fmt.Fprintln(os.Stderr, err)
		return 1
	}
	return p.Main()
}
