# Setting up the M5 MacBook as the second machine (2026-12-12)

## The short answer

**Yes, install Blender on the Mac, but as a render helper, not a second studio.** The Windows laptop stays the main
machine: Claude Code, the kit, the narrator (VoiceStudio), the dashboard and uploads all stay there. The Mac does
one job: it renders whole shots (Blender, and later the HyperFrames edit) that Windows sends it, while Windows keeps
working.

**Do you need it this week?** Not really. A 30-second Short is about 720 frames, about 12 minutes of Blender on the
3060 (measured: about 1 s a frame on a heavy scene). The Mac pays off from week 2, when the weekly 8-10 minute
episode starts: its Blender shots take about 2 hours on one machine, about 1 hour split across both, and the
Windows laptop stays free for voice and editing meanwhile. So: set it up this week (about an hour), test it on one
Short, use it from the first long episode.

## Who does what

| Windows (RTX 3060), main | Mac (M5), render helper |
|---|---|
| Claude Code, the kit, scripts, critics | Blender renders of whole shots (Metal) |
| The narrator (VoiceStudio, locked profile) | Later: HyperFrames / final renders of finished edits |
| Blender renders (OptiX), building and checking shots | Watching previews on a second screen |
| Dashboard, `.env`, all uploads | Nothing with passwords or tokens |

Why this split:
- **Same speed for Blender.** Blender's own benchmark (5.2, Cycles GPU): M5 about 1983, RTX 3060 Laptop on OptiX
  about 1964. A shot takes about as long on either, so split shots about 50/50 (less on an Air, below).
- **The narrator stays on one machine.** The locked voice lives in VoiceStudio on Windows; a second copy is a chance
  of a different-sounding narrator.
- **Secrets stay on one machine.** `.env`, the YouTube and Meta sign-ins never go to the Mac.
- **Never split one shot across both machines.** Metal and OptiX can render slightly differently; a shot that
  changes look halfway would show. Whole shots per machine only.

## Which Mac it is

**The user's Mac is a MacBook Air M5 (confirmed 2026-12-12): give it about a third of the shots, short ones
first.** Why Air or Pro matters:
- **Pro**: give it about half the shots.
- **Air**: short renders are close to the Pro (one review: 2:37 vs about 2:22 on Blender's BMW scene), but it slows
  under long loads (games measured about 40% behind the Pro; long Blender runs not measured). Give it about a third
  of the shots, keep it on a hard surface, plugged in.

16 GB is enough for our scenes; keep any one scene under about 10 GB (Blender shows memory in the status bar).

## Setup, step by step (about an hour)

You do the installs and sign-ins on the Mac; I can't reach it until step 4 is done.

**1. Update macOS** (System Settings > General > Software Update). Plug it in for all of this.

**2. Install the tools.** Install Homebrew from brew.sh (one command in Terminal), then:
```bash
brew install node@22 git ffmpeg syncthing
```
**Blender: download 5.2.5 LTS for Apple Silicon from blender.org**, the exact version on Windows (not `brew`,
which gives the newest). Same version on both machines, or shots may differ.

**3. Stop it sleeping while it renders.** System Settings > Battery > Options: turn on "Prevent automatic sleeping on
power adapter when the display is off". Keep the lid open (screen can go dark). A closed lid only stays awake with an
external display attached; the `pmset` tricks for closed lids work on some macOS versions and not others. Every render
command also runs inside `caffeinate -i`, which keeps it awake for that render.

**4. Let Windows send it work (SSH).**
- Mac: System Settings > General > Sharing > **Remote Login** on, "Only these users": your user. Note the address it
  shows (like `name@Your-MacBook.local`).
- Windows (PowerShell), make a key and copy its public half to the Mac:
```powershell
ssh-keygen -t ed25519
```
```powershell
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh name@Your-MacBook.local "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
```
  (It asks for the Mac password once, typed by you. After that no password is needed.)
- Test: `ssh name@Your-MacBook.local "echo ok"` prints `ok` without asking anything.
- Only if the two laptops are often on different networks: Tailscale (free personal plan, unlimited devices) gives
  the Mac a fixed address from anywhere. On the same Wi-Fi, not needed.

**5. The project on the Mac.** Clone the repo (you sign in to GitHub there yourself), then install:
```bash
git clone https://github.com/Muntajir11/yt-automation.git ~/yt-automation && cd ~/yt-automation && npm ci
```
No `.env` on the Mac.

**6. Sync the episodes (Syncthing, free).** On the Mac `brew services start syncthing`; on Windows install Syncthing
(syncthing.net). Open `http://localhost:8384` on both, add each other as devices, and share one folder:
Windows `E:\YOUTUBE AUTOMATION PIPELINE\studio` <-> Mac `~/yt-automation/studio`. (If macOS blocks it, give
Syncthing Full Disk Access in Privacy & Security.)
The rule that keeps it clean: **the Mac writes only into `out-mac/` folders** (`film/blender/out-mac/`), Windows
never writes there. Then the two never edit the same file, and Syncthing never makes conflict copies.

**7. Test once.** I render the same Blender shot on both machines and compare the time and the frames side by side.
That tells us the real Mac share (and whether Metal looks the same as OptiX for our look) before we trust it with a
film.

## How a render goes, once it's set up

I plan the shots, give each machine whole shots by estimated time, and start the Mac ones from Windows:
```bash
ssh name@Your-MacBook.local "cd ~/yt-automation && caffeinate -i /Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P studio/episode-N/film/blender/shot-03.py -- --cycles-device METAL"
```
The frames land in `out-mac/` and Syncthing brings them to Windows, where the edit uses them. `--cycles-device
METAL` is set on the command line because setting it from a script has failed on some Macs (Blender bug #114326).
EEVEE uses Metal on its own.

**Later: HyperFrames renders on the Mac.** The final render of an edit is mostly Chrome and CPU work. On Apple Silicon
with macOS 15+, Remotion (which HyperFrames-style renders resemble) captures frames through shared memory, which
Windows can't; native arm64 Node matters (under Rosetta it is up to 2x slower). Worth trying once the Blender split
works: Windows builds the next chapter while the Mac renders the last one.

## What I need from you

1. The macOS version (it is an Air).
2. Steps 1-6 done, then the Mac's SSH address (`name@...local`).
3. Then say "test the Mac" and I'll run step 7 and add the two-machine steps to the skill.

## Not verified

- EEVEE speed on the M5 (only Cycles is benchmarked; step 7 measures it).
- Whether Metal and OptiX look the same for our shots (step 7).
- Metal GPU rendering over an SSH session: expected to work while you are logged in on the Mac, but untested here.
- How much the Air slows on a long Blender render (only games and short renders were measured).

## Sources

- Blender Open Data (5.2 scores): https://opendata.blender.org
- `--cycles-device METAL` and the script-preference bug: https://projects.blender.org/blender/blender/issues/114326
- Air vs Pro: https://gizmodo.com/m5-macbook-air-review-a-laptop-with-real-middle-child-energy-2000732830 ;
  https://www.notebookcheck.net/Apple-MacBook-Air-13-M5-gasps-for-air-as-MacBook-Pro-14-M5-shows-40-higher-gaming-performance-in-Cyberpunk-2077.1264788.0.html
- Keeping a Mac awake, lid closed: https://www.raycast.com/guides/how-to-keep-your-mac-awake ;
  https://pasqualepillitteri.it/en/news/779/disable-laptop-sleep-lid-close-ai-agents
- Remotion on Apple Silicon: https://www.remotion.dev/docs/shared-memory-capture ;
  https://www.remotion.dev/docs/troubleshooting/rosetta ; https://www.remotion.dev/docs/performance
- Syncthing autostart: https://docs.syncthing.net/users/autostart ; https://formulae.brew.sh/formula/syncthing
- Tailscale free plan: https://tailscale.com/docs/reference/faq/pricing
