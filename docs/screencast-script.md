# Screencasts: the terminal demo and the diagram

```bash
just screencasts 2.5.0              # released binaries, downloaded and checksummed
just screencasts 2.5.0 path/to/sopsy  # another binary for the Mac half
```

Nobody types a PIN or touches a key. It takes about four minutes and writes `public/demos/`:

| Files | What |
| --- | --- |
| `terminal.gif`, `.webp`, `.mp4`, `.png` | The terminal demo; `/start` plays the mp4, the png is its poster |
| `diagram.gif`, `.webp`, `.mp4` | One round of the home page diagram |

**The names never change.** The sopsy README and blog posts load them from `https://sopsy-cli.dev/demos/…`, so a new recording replaces them in place. GitHub does not play videos in a README: use the GIF there. Each GIF loops and stays under 2 MB, which the command and the tests check. The server caches these files for years, so link them with a version, `?v=2.4`; the site adds its own.

The build also copies `terminal.gif` to `/sopsy-demo-enclave.gif` and `/sopsy-demo-yubikey.gif`, which older pages load.

No file changes unless all of them were made.

## The story

`docs/screencast/team.yml`, for someone who has never heard of sopsy. A short comment before each step says why it matters; keep every one of them true.

1. Grace, on Linux, shows her YubiKey with `ykman`, sets up the repository, and encrypts a made-up key: the name stays readable, the value does not.
2. Alan, on a Mac, has the repository and cannot read the secret.
3. Alan asks to join with a key in the Mac's Secure Enclave; Grace approves.
4. Alan runs a command with the secret.

## What is real, and what is simulated

Real: the released `sopsy` (on Linux and on the Mac), `sops`, `age`, `age-plugin-tagpq`, `git` and `bash`. Encryption, approval and decryption happen, and every line of output is what a program printed during the recording; nothing is edited afterwards. The keys are real post-quantum `age1tagpq1…` keys.

The recorder types the comments and commands (and `y` and the PIN at the prompts). The prompt is bash's own expansion of `PS1`.

Simulated, by one Go program (`docs/screencast/standins`) that keeps private keys in plain files:

| Stand-in for | What it imitates |
| --- | --- |
| `age-plugin-yubikey` 0.6.0 | Its identity format, its PIN prompts (to make a key: PIN, no touch; to decrypt: PIN) and its messages. It does not wait for a touch: the real one waits silently, and sopsy announces the touch. |
| `age-plugin-se` 0.3.0 | Its `keygen` output. The real one shows nothing in the terminal; the Touch ID dialog is macOS's and is not recorded. |
| `ykman` 6 | `ykman list` and `ykman info` for a YubiKey 5C NFC with the made-up serial number 12345678. |

## Two machines

Grace's half runs in a Linux container (`docs/screencast/linux_box.rb`) with the host name `linux-omarchy`, on the image of the sopsy repository's `Dockerfile`:

```bash
docker build -t sopsy - < Dockerfile   # in the sopsy repository
```

It has no network and gets one folder of the Mac: the bare repository both people push to. Alan's half runs on the Mac, under `/tmp/sopsy-demo`. Nothing reads your keys, your keychain or a plugged-in key: the demo's `PATH` holds only the tools linked there, the stand-ins, and `/usr/bin:/bin`.

## When a release breaks the story

The command stops, and shows the output, when a step exits with an error, does not finish in 60 s, or lacks a line listed under `expect:`. Treat that as a finding about the release before changing the session file.

## Needed

A Mac with Docker (or OrbStack), `go`, `bun`, `git`, `bash` 5, `sops`, `age` 1.4 or newer, `agg`, `ffmpeg`, `img2webp` and `gif2webp` (from `webp`), `gifsicle`, `curl`, Chrome (`CHROME=/path` if it is not found), and the font FantasqueSansM Nerd Font Mono.

`KEEP_TAKE=1` keeps `/tmp/sopsy-demo`, with the `.cast` file, for a look.
