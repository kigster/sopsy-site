# Screencasts: the two terminal demos and the diagram

```bash
just screencasts 2.5.0              # the released binary, downloaded and checksummed
just screencasts 2.5.0 path/to/sopsy
```

Nobody types a PIN or touches a key. It takes about two minutes and writes `public/demos/`:

| File | What |
| --- | --- |
| `sopsy-demo-enclave.mp4`, `.png` | Terminal demo on `/start` and its poster |
| `sopsy-demo-yubikey.mp4`, `.png` | The same story with YubiKey keys |
| `sopsy-diagram.mp4`, `.gif`, `.webp` | One round of the home page diagram, for announcements |

No file changes unless all of them were made.

## The hardware is simulated

The demos run the real `sopsy`, `sops`, `age` and `git`. The Secure Enclave and the YubiKey are **stand-ins** (`docs/screencast/standins`): real post-quantum `age1tagpq1…` keys, but kept in plain files. Encryption, approval and decryption really happen, and everything on screen is what those programs printed. The page says so under each video.

What a recording therefore does not show: the Touch ID dialog, a blinking YubiKey, and the plugin's own PIN prompt. The YubiKey keys use `-c never`, so a real run would not ask for a PIN either; it would wait for the touch that sopsy announces.

## The story

`docs/screencast/enclave.yml` and `yubikey.yml`:

1. Grace runs `sopsy init`, puts a made-up key into `.env`, encrypts it, and shows that the name stays readable.
2. Alan runs `sopsy join "Alan Turing" --git`.
3. Grace runs `sopsy approve "Alan Turing" --git` and vouches.
4. Alan runs `sopsy run -- …`: no plaintext file.
5. `sopsy recipient list` shows who approved whom.

Both people are folders under `/tmp/sopsy-demo`, with a local bare repository as `origin`. Nothing reads your keys, your keychain or a plugged-in key: the demo's `PATH` holds only the tools it links there, the stand-ins, and `/usr/bin:/bin`.

## When a release breaks the story

The command stops, and shows the output, when a step exits with an error, does not finish in 60 s, or lacks a line listed under `expect:`. Treat that as a finding about the release before changing the session file.

## Needed

`go`, `bun`, `git`, `sops`, `age` 1.4 or newer (for `age-plugin-tagpq`), `agg`, `ffmpeg`, `img2webp` (from `webp`), `curl`, and Chrome (`CHROME=/path` if it is not found).

`KEEP_TAKE=1` keeps `/tmp/sopsy-demo`, with the `.cast` files, for a look.

## From GitHub

The **Screencasts** workflow runs the command on Linux and opens a pull request. Start it by hand, or from a release:

```bash
gh workflow run screencasts.yml -R kigster/sopsy-site -f version=2.5.0
```

A `repository_dispatch` of type `sopsy-release` with `{"version": "2.5.0"}` does the same. Versions not ending in `.0` are skipped. Opening the pull request needs "Allow GitHub Actions to create and approve pull requests" in the repository's Actions settings.
