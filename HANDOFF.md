# Handoff: Higher Rank tournament site, version 3.0

Written by Claude (Anthropic) on 21 December 2026 for the next assistant ("Astra", ChatGPT) and for
the owner, Nick Young. This copy is identical to the approved build. The original lives in a separate
repository that stays with Claude; this one is the shared space.

## 1. What this site is, and who it is for

Higher Rank is producing an **invite-only Fortnite Zero Build duos tournament** (ten teams of two,
one trophy). This website is the event's showpiece. The owner sends it to:

- **players** (mostly on phones, shared through Discord): hype, the stage, the teams, how to get in;
- **sponsors and partners** (mostly on PCs): a sense of production quality and where a brand appears;
- **producers / esports companies** who might help run the event.

Higher Rank's wider marketing and web-design business has its **own separate website**. This site
deliberately does not sell those services and has no links out to that site for now.

The bar the owner has set: it should look close to real (his reference is the artwork in his
"Valhallan Executive Proposal" deck, which Astra made with him: the chrome-and-crystal trophy, the
broadcast desk with backlit switcher keys, the arena with glossy stage and lit desks), stay crisp,
and run smoothly on ordinary hardware.

## 2. The three pages

| Page | File | What happens |
|---|---|---|
| Home | `arena/index.html`, `arena/src/main.js` | First visit of a session: a short pre-rendered walkout video into the arena (no sound, no button; "Skip intro" or Esc). Then a live 3D arena: scrolling moves the camera through four stops — **The prize**, **The players**, **The backers**, **Want in?** — each with a glass pane. |
| Tournament | `arena/tournament.html`, `arena/src/tournament/` | The centre stage close up: ten team stations round a turning championship cup, a card grid of the ten teams. Click a card: the camera flies to that team's chairs; arrows / scroll / swipe / Prev-Next go round the stage team to team; "Back to the grid" or Esc returns. "Drop in" fires a burst. |
| Command Center | `arena/command.html`, `arena/src/command/` | Inside the production booth above the arena, at the director's seat: a backlit production switcher, scopes, a monitor wall with live feeds of the arena, glass looking out. Three desks (Broadcast, Sponsors, Run of show): click one, scroll, or use the buttons to glide to it and read a short brief. Mouse moves the view a little ("look around"). |

URLs on Vercel: `/`, `/tournament` (also `/tournament.html`), `/command` and `/command-center`.

## 3. Run it

Needs Node 20+.

```bash
cd arena
npm install
npm run dev        # local preview, open the address it prints
npm run build      # static site into arena/dist (this is what Vercel serves)
npx vite preview   # serve the built site
```

`prebuilt/` is the same site already built, for looking without Node (serve it with any static server,
for example `python3 -m http.server -d prebuilt`). Rebuild it from `arena/` after changes; do not edit it.

Hosting: Vercel, project root `arena`, build `npm run build`, output `dist`. The live address
`higher-rank-tournament.vercel.app` currently shows an **older** approved build, not 3.0, and belongs to
the owner's production project: do not deploy there.

## 4. How it is built

Plain JavaScript modules, Vite, **Three.js** (r187) for 3D, **postprocessing** for bloom / tone mapping
/ focus, **Lenis** for smooth scroll on the home page. Fonts: Archivo (display), IBM Plex Mono (labels).
No framework, no backend.

Everything 3D is built in code (no 3D model files). Graphics are drawn on canvases at load time.
The only media files are the walkout videos (`arena/src/walkout/*.mp4`) and fallback posters (`poster.jpg`).

### Where things are

| What | File |
|---|---|
| Home page scroll story: camera keyframes, glass pane paths, power-up timing | `arena/src/choreography.js` |
| Home page setup, effects, frame loop | `arena/src/main.js` |
| The arena itself (stage, halo screens, display ring, truss, beams, stands, crowd) — shared by all three pages | `arena/src/arena.js`, sizes in `arena/src/dims.js` |
| Shaders (LED walls, beams, floor, crowd, dust, light strips) | `arena/src/materials.js` |
| Canvas graphics (LED wall content, display ring, pane artwork, trophy icon) | `arena/src/textures.js` |
| Glass panes and buttons | `arena/src/glass.js`, `arena/src/seam.js`, `arena/src/style.css` |
| Device profiles and the frame-rate governor | `arena/src/quality.js` |
| Walkout intro (video playback + fallbacks) | `arena/src/walkout-ui.js`, `arena/src/walkout.js` |
| **Sponsor list (one place for all pages)** | `arena/src/sponsors.js` |
| **Teams (names, seats confirmed)** | `arena/src/tournament/teams.js` |
| **Championship cup (3D trophy)** | `arena/src/tournament/cup.js` (older "Reactor" trophies: `trophy.js`, shown with `?reactor=1..4`) |
| Tournament stage, stations, chairs, desks | `arena/src/tournament/stage.js`, chair/desk models `arena/src/gear/esports.js` |
| Tournament camera shots, lightning, page UI | `arena/src/tournament/camera.js`, `sparks.js`, `ui.js`, `main.js` |
| Command Center room, desks layout, equipment models | `arena/src/command/room.js`, `stations.js`, `gear.js` (incl. `productionSwitcher`) |
| Command Center screens (what each monitor shows), live feeds | `arena/src/command/screens.js`, `feeds.js` |
| Command Center desks, camera glide, briefs | `arena/src/command/desks.js`, `main.js`, `briefs.js`, `command.html` |

### Device profiles and fallbacks (keep these working)

- **Full** (gaming PC / good graphics card), **light** (built-in Intel/AMD graphics: lower resolution,
  fewer effects, no live blur), **phone**. Forced with `?q=light`, `?q=low|mid|high`.
- A governor lowers resolution if frames run slow and raises it when there is room.
- No WebGL 2 or a software renderer: a poster image replaces the 3D and the page still works (`?nogl`).
- Reduced motion: no camera flights, instant cuts (`?reduced`).
- Shallow focus (depth of field) on the tournament page only on full profile desktops (`?dof` forces, `?nodof` turns off).

### Useful page options

`?test` (exposes `window.__hr` hooks for repeatable frames: `renderAt`, `open`, `close`, `hover`,
`pointer`, `shot`, `cameraState`...), `?walk` / `?nowalk` (force or skip the intro), `#stats` (frame rate
and resolution readout), `?msaa=0`, `?accent=<name>`.

## 5. Checking your work

The tools render the built pages in headless Chrome with SwiftShader (software graphics), so they are
slow and they are **not** a substitute for looking on a real graphics card and a real phone. They
expect Chrome at `/usr/bin/google-chrome` and Python Playwright (`pip install playwright`).

```bash
cd arena && npm run build
python3 -I tools/check_seam.py dist          # buttons, all pages           (20 checks)
python3 -I tools/check_intro.py dist         # intro plays by itself, silent (5)
python3 -I tools/check_trophy.py dist        # trophy renders, stage / close / drop-in (10)
python3 -I tools/check_teamnav.py dist       # team-to-team navigation      (10)
python3 -I tools/check_desks.py dist 3       # Command Center desks, scroll, look-around (65)
# screenshots
python3 -I tools/shoot.py dist out both 0,1,2,3,4
python3 -I tools/shoot_tournament.py dist out both "8|js:document.querySelectorAll('.card')[2].click()@12"
python3 -I tools/shoot_command.py dist out both "12" "&msaa=0"
python3 -I tools/shoot_cup.py dist out
```

All of these passed on version 3.0 (21 Dec 2026).

## 6. Hard-won lessons (read before touching shaders)

- **NaN kills frames on Windows/Intel (ANGLE on D3D):** `pow()` of a value a hair below zero is NaN and
  bloom spreads one NaN pixel over the whole frame (it showed as black flicker). Clamp every `pow()` input.
  SwiftShader does not show this bug; the owner's Intel PC does.
- **Bright white type blooms into a blur.** LED materials cap white content (`ledMaterial({ clamp })`);
  keep text below the glow threshold.
- **Bright blue goes pale** under the ACES tone curve: the cup's crystal keeps its blue saturated and
  not too bright on purpose.
- **Chrome needs something to reflect.** The cup has its own sharp studio environment
  (`cupEnvironment()` in `cup.js`) with highlights capped so they read as glints, not blobs.
- **Live backdrop blur is expensive** on built-in graphics; the light profile turns it off.
- **One scroll gesture = one step.** Trackpads keep sending events for a second after a flick; the
  Command Center and team navigation wait for 220 ms of quiet before accepting the next step.

## 7. Known gaps (where 3.0 is still short of the owner's reference art)

- The crowd is points of light (wristbands, phones), not people.
- Chairs and desks are simple models with better lighting and contact shadows, not detailed products.
- The stage floor is glossy but does not mirror the desks.
- On phones the Command Center heading still sits over the bottom of the switcher.
- Everything above was checked only in software rendering; real-GPU performance of the newest work
  (the cup, the switcher, shallow focus) has not been measured.
- Site wording still says "date, prize and rules to be announced" and "invite only, ten duos". The
  owner's proposal deck mentions a February 2027 target, a $1,000 minimum prize pool and a possible
  13-duo final; **none of that is confirmed for the site** — ask the owner before changing wording.
  Sponsors beyond Higher Rank are not confirmed either.

## 8. What the owner is asking for now

He wants Astra's eyes on this build: ideas, critique and, where agreed, tweaks — especially anything
that brings it closer to real without making it slower. Please write findings as a list he can read
(what you saw, why it matters, what you would change, rough cost), and keep any code changes on your
own branch with patch notes, so Claude can review them and bring over what the owner approves.
