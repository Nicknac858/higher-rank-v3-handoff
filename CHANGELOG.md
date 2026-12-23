# Changelog / patch notes

Newest first. Dates are 2026, Pacific time. "Owner" = Nick Young (Higher Rank).

---

## astra/v6-1-finish — 23 Dec 2026

### Team numbers, lighting and camera

- In arena/arena.html and arena/src/arena6/{app.js,floor.css,identity.js}, replaced location names with the roster's team IDs. Team 10 occupies the former front right position. The lineup lists teams numerically and swipes follow physical neighbours. The beveled overlay, glass monitors and desk fascias share the same number. No labels above the chairs. The arena menu offers Auto, Ultra and Light. A shared seat opens with automatic graphics.
- In arena/src/arena6/{world.js,workshop.js}, arena/src/tournament/{stage.js,cup.js} and arena/src/audience.js, added individual upholstery accents, stitched head pillows, headset hardware, balcony lamps, crowd reactions and a turned plinth. Added pixel filtering to fine crystal veins, smoothed the trophy ribs, used the detailed crystal on standard mobile and added postprocess antialiasing on every profile. Retained the low-cost software rendering path and reduced motion support.
- In arena/src/arena6/camera.js preserved velocity on redirects, softened the rise from the chairs, widened portrait player framing and enabled vertical orbit and pinch distance on the trophy. Updated the glass controls in arena/src/style.css. In arena/src/command/main.js, use wheel event timestamps and allow a longer inertia tail for small trackpad deltas so slow frames don't split a single gesture.
- Cost versus V6 for the public floor is about 4.2 KB more compressed JavaScript and 2.2 KB more compressed CSS. Ten shared screen textures need about 15 MiB with mipmaps on full detail or 3.75 MiB on mobile Auto. The new lamps and pedestal add three draw calls per scene pass. Full trophy geometry measured 18,948 triangles out of a 40,000 budget. Resolution and reflection quality adapt locally. Ultra can cost more GPU time and memory on older phones.

### Checks

- Built with npm run build and npm run build:offline. Ran arena/tools/check_camera6.mjs (61,410 samples) and check_arena6.py on desktop and mobile viewports with SwiftShader. Verified 20 chair targets, gesture order, team numbers, roster, detail views and no-WebGL fallback. Checked control layout at 12 additional sizes and changed graphics profiles at Team 10. The separate read-only build excludes the form and invite API. Checked the extracted ZIP in offline Chromium.
- Intro 5/5, seam 20/20, team navigation 10/10 and trophy 10/10. The first Command Center run passed 65/68 with sampled motion. One long scroll triggered a second desk and shifted the two subsequent expectations during parallel WebGL work. A separate run also exposed a missed wheel step. After changing the event timing, reran the affected Command Center group in isolation, 8/8 passed. No physical phone or gaming GPU benchmark.

## astra/v6-floor — 22 Dec 2026

### Input responsiveness on software WebGL

- After a slow click in hosted Chrome, added frame pacing to arena/src/arena6/world.js. Software WebGL renders the selected 3D angles on demand and skips flights and idle effects. Hardware rendering retains the continuous camera unless startup shows consecutive frames over 270 ms. On those devices, prioritize input and skip queued frames. Retested the desktop and mobile WebGL paths, camera samples and offline interaction without a forced motion preference.

### One continuous tournament camera

- Replaced the mode switch in arena/arena.html with the live WebGL floor. In arena/src/arena6, camera.js takes the same lens from the approach through the chairs, hanging headset, player view and trophy. The camera follows the shortest arc around the stage and lifts above furniture. app.js and floor.css handle the roster, wheel, touch, keys, fullscreen, reduced motion, deep links and return controls. No labels float over the chairs. Visitors without WebGL 2 get a labeled fallback with the lineup.
- world.js and workshop.js add shoulder cushions, sewn trim, earcup hardware, more directional highlights, crisper floor reflections, a restrained LED ribbon and depth of field on capable PCs. The optional closeLens setting in src/tournament/{stage,station05}.js turns the boom headset toward the camera. Shared geometry keeps a headset on every desk's chair. V4 defaults remain available. The arena now loads about 289 KB of compressed script up front in place of V5's optional 3D download. The four cinematic pictures are no longer loaded for the live arena.
- Built with npm run build and created a read-only public build and offline package. Verified the extracted offline arena in Chromium with networking disabled. The standalone preview omits invite submissions and contact links. The existing site, V4 and V5 have separate checkpoints.
- Ran tools/check_camera6.mjs for 60,456 camera samples and tools/check_arena6.py on desktop and phone sizes with SwiftShader. Checked all 20 chair targets, headset, player view, trophy, gestures, roster, status, orbit and the WebGL fallback. Checked control layout at 12 additional sizes, including small landscape phones. Passed the intro (5), seam (20), team navigation (10), trophy (10) and Command Center (68 with sampled motion) checks. No physical phone or GPU benchmarks.

## astra/v5-arena — 21 Dec 2026

### Tournament floor and player view

- Linked the Home and Command Center tournament actions to arena/arena.html. Kept tournament.html available for existing links. Updated arena/vite.config.js, tools/build_offline.mjs and the expected destination in tools/check_desks.py.
- Added src/arena5 with four approved camera images, moving lights, chair hit regions, a headset shortcut to the player's seat and a close-up of the trophy. Replaced the floating labels with a light on the selected desk and a status at the edge of the screen. The ten duos use the same cinematic close-ups. The roster supplies each desk's status.
- Added an optional real-time 3D tour, including drag controls and camera positions for each duo. An optional badge in src/tournament/stage.js lets V5 reuse the original geometry while keeping V4's materials by default. The four new WebP files total 1.17 MB. The online tour loads roughly 282 KB of compressed script on demand. Offline builds include it up front.
- Built the site and a separate read-only preview without registration, submission code or contact links. Tested all twenty chair targets, team selection, the headset, trophy, history and navigation at ten sizes with tools/check_arena5.py. Checked the 3D controls in Chromium with SwiftShader at desktop and phone sizes and sampled a moving camera trip. Verified the extracted ZIP with networking disabled. Physical device performance is unmeasured.
- Passed intro (5), seams (20), team navigation (10), trophy (10) and Command Center phase 3 with sampled motion (68). The first simultaneous run missed a scroll step. A separate rerun passed the sequence unchanged.

## astra/v4-1-lineup — 21 Dec 2026

### Entrance, attention cue and lineup checks

- In arena/src/tournament/{main.js,stage.js,teams.js,lineup.css} and arena/tournament.html, add a preview entry at ?lineup with a lightweight option, separate the gate from the interactive floor, sweep the truss light onto the active duo and sync monitor power to the landing. Share one close-up kit between the ten desks. Reuse the existing crowd, scene, camera and device tiers.
- Added arena/tools/check_lineup.py for touch, mouse, keyboard, history, sharing, visible seat labels, trophy return and public form exclusion. The optional --render check samples WebGL camera and light changes. Verified the read-only build at 11 desktop and phone sizes and rendered the camera trip in Chromium with SwiftShader. Existing home/booth checks passed including 68 Command Center checks (phase 3, sampled motion). Reran the trophy, navigation, Station 05 and button suites after lighting changes. No frame-rate claim for physical phones or graphics cards.
- The public review omits registration and contacts. The existing invitation database, owner copy, Vercel and the v4-station-05 branch are unchanged.

### The Lineup

- New review branch from astra/v4-station-05, c36dc3f241d958fade232ad474cc0571ede7b7fc. No change to main, Vercel, or prebuilt.
- arena/tournament.html and src/tournament/{ui.js,style.css,lineup.css,main.js} replace duplicate seat banners with a single roster and ten projected chair targets. Desktop offers immediate entry. Touch can preview, swipe and enter. Keyboard controls, browser history and the original team tour remain available. Handles and confirmations come from teams.js. No unverified players or images added.
- camera.js moves the overview above one shoulder of the stage. stage.js and main.js redirect a truss fixture onto the selected chairs and coordinate screen power, piping, floor trim and lighting. cup.js refracts the internal crystal fractures and moves the chrome reflections. No additional render target. lineup-{wide,tall}.webp are existing arena renders for devices without WebGL, one image per orientation (435 or 390 KiB).
- Built with Vite. Chromium passed Station 05 (23), team navigation (10), button (20), intro (5) and trophy (10) checks. The trophy uses SwiftShader for both rendering tiers. Verified fallback layouts at 11 viewport sizes and ran preview/check.mjs against temporary data. Physical GPU performance is unmeasured.

## astra/v4-station-05 — 21 Dec 2026

### Station 05 player preview

- Built from astra/arena-realism at 338763dec0477d7cf6f68e0d769e6206690f516f. Leave main, prebuilt, the earlier hosted preview and Vercel unchanged. This review covers one station.
- arena/index.html links the Players and invitation sections to tournament.html?station=05. arena/tournament.html and src/tournament/{main.js,player.css,player.js} support a direct landing, keyboard and swipe navigation, history, request form, email backup, copied URL, native sharing and a 1080 × 1920 PNG. A request never assigns a seat. Use a signed-in account with preview access to open a private link.
- src/tournament/{camera.js,stage.js,station05.js} add two camera compositions, cyan screens, stitched panels, a headset, monitor supports, braided leads, moving washes and more visible audience lights. Close detail is batched in four material groups plus four washes. Render fewer facets on phones and integrated graphics. Pause rendering behind open dialogs. The two station-*.webp files are frames of the new 3D scene for loading, fallback and card design. The floor JS and CSS add about 6.8 KiB gzip. Stills are 428 KiB landscape and 297 KiB portrait. The card is composed on demand.
- Private review hosting serves the Vite dist as client assets with preview/index.js as the Worker entry, DB as a D1 binding and the ordered SQL in preview/drizzle. Only /api/invites accepts submissions. No public list, outgoing messages, or reserved seats. A static host without that endpoint retains email fallback. To review requests, use the owner's database table station_requests. Confirm public intake and abuse controls separately before a public release.
- Ran npm run build, node preview/check.mjs (Node 24, in-memory SQLite) and CHROME=<browser> python3 -I tools/check_station.py dist (23 passes). Browser tests use a simulated receipt, failure and two independent phone contexts. Reviewed desktop and portrait frames in Chromium 158 with SwiftShader. Existing checks passed for intro (5), buttons (20), navigation (10) and trophy (10). The Command Center check runs separately. These checks do not measure discrete GPU, integrated graphics or Galaxy S23 Ultra performance. Verify before extending the close-up to all ten teams.

---

## astra/arena-realism — 21 Dec 2026

### Add an offline review build for desktop

- Run `npm run build:offline` in `arena`. Extract the complete review folder and open `index.html` in a WebGL2 browser with graphics acceleration. Keep the three HTML pages and media folder together. The normal production build is unchanged.
- Added arena/tools/build_offline.mjs and the script in arena/package.json. Ignored its output in .gitignore. Each page embeds its fonts, styles and code to avoid local module restrictions. Separate copies of the shared script make the review folder about 20 MB before compression.
- Built both variants, checked ZIP integrity, then extracted to a directory with spaces. Verified muted intro playback, Escape, local page links, fonts and WebGL rendering on all three pages in Chromium with networking disabled and SwiftShader test mode.

### Align the booth controls and verify the integrated arena

- Moved the Run of Show hit area and marker in arena/src/command/desks.js to match the new camera. The original hit area intercepted clicks toward the glass. Verified the three desks, clear glass, pointer, keyboard, reduced motion, phone rotation, URL shortcuts and fallback.
- Added three checks in arena/tools/check_desks.py for selecting a sponsor, seeing the physical displays change and restoring them on exit. Its optional --sample-motion flag uses test-only hooks in arena/src/command/main.js to sample all 121 camera positions per glide and render checkpoints instead of rasterizing every intermediate frame. The default full-render test remains available.
- Built with npm run build. Across the branch, Chromium with SwiftShader passed check_seam (20), check_intro (5), check_trophy (10), check_teamnav (10) and check_desks phase 3 --sample-motion (68). Reviewed desktop and phone frames from Home, the floor, Team 3, the trophy, the booth and Sponsors. Hardware frame rates on Intel, discrete GPU and S23 Ultra remain unverified.
- Compared with the v3.0 build, initial gzip JS and CSS rose about 3.1 kB on Home, 3.4 kB on the floor and 5.4 kB in the booth. The walkouts are byte-identical. They still show the previous seating during the recorded approach.

### Bring the camera to the player stations

- Rebuilt the chair details, layered upholstery, piping, stitched rank marks, desk cabling and ventilation in arena/src/gear/esports.js and arena/src/tournament/stage.js. Contact shadows under the casters help ground the seats.
- Adjusted the duo camera and the position of the team controls in arena/src/tournament/{camera.js,main.js,style.css} so the two seats and trophy stay in view. Checked the stage and Team 3 in desktop and phone renders, refined centering and margins, and exercised card, next, previous and zoom behavior in the navigation checks.
- Per player the shared chair and equipment geometry adds 616 triangles on low detail and 1,612 on high detail before stage trim. No external textures or model downloads added.

### One arena for the arrival, floor and five cameras

- `src/tournament/layout.js` defines the ten two-seat transforms from the existing team angles. `src/arena.js` now instances lightweight pairs at those transforms for Home and the booth, with the detailed floor using the same coordinates. Left both silent video files intact. `src/main.js` times the live equipment lights and trophy rise to the recorded empty plinth as the video dissolves.
- `src/tournament/deck.js` projects short reflections from the plinth and desk lights onto the raised deck in two draws, with no mirror render target. `src/audience.js` adds layered silhouettes at existing spectator positions in a single instanced draw. The crowd shares light and motion uniforms. Up to 4,300 figures for phones and integrated graphics or 9,000 on full, each two triangles.
- Built all three pages and inspected stage and seat views. The 20 navigation and button checks, 10 team checks and silent intro checks passed on the integrated build. Headless software rendering does not predict device frame rates.

### Sponsor placement preview

- The Sponsors desk now opens on an available local placement. Each choice updates a feed overlay, programme identifier, stage fascia and arena ribbon together. Closing the desk restores the rotation. Availability is explicit in `src/sponsors.js`. No names, rates or dates added.
- Changed `arena/command.html`, `arena/src/arena.js` and `arena/src/command/{briefs,main,screens,stations,style.css}`. The selection reuses one extra 2048 × 128 texture and releases it on change or exit. No extra camera feed.
- Built and compared the local opening and Higher Rank in desktop and mobile renders. Tightened the phone sheet so the inquiry action is easier to reach. Fallback shows the slot list without preview controls.

### Director’s desk and phone view

- Replaced the flat lights with moulded, labelled, illuminated caps over black wells. Added engraved scales, knob skirts, a guided T-bar, brushed finish and elongated spills in `arena/src/command/{gear,switcherSurface,room}.js`. The same switcher state drives red programme and cyan preview keys. One shared atlas and one engraved faceplate add one opaque surface without per-key draw calls.
- Adjusted the overview in `command/main.js` and moved the phone heading above the console in `command/style.css`. Built and inspected 1280×720 and 390×844 frames with the five feeds running, then tuned task lighting and framing. The first trophy regression passed 10/10 on full and light.

### Shield and wing trophy

- Recut the spinning cup in `arena/src/tournament/cup.js`. Twin swept wings frame a double-sided faceted sapphire with three tapered chevrons, dark channels and an interwoven stem. The crown stays visible in profile. Retained the name collar, drop pulse, rise, lightning endpoints and detail settings.
- Built with the pinned dependencies and original walkouts. Inspected stage, low-angle, close and team renders in Chromium with SwiftShader. The full trophy measures 11,296 triangles against the 40,000 limit. No new downloads or render pass. Final regression results below the branch summary.

---

## 3.0 — approved 21 Dec  (this copy; original commit `df2ae29`)

Goal: bring the site closer to the realism of the owner's proposal artwork.

- **Championship cup** (`src/tournament/cup.js`): the trophy from the proposal, built in 3D — a
  six-sided faceted blue crystal inside polished chrome (blade ribs rising into horns, chevron bands,
  crossed bands at the waist), turned chrome stem, black marble base with a name collar. It turns
  slowly; cracks inside the crystal fire like blue lightning, each on its own clock. Electric-blue arcs
  jump between the horn tips. Chrome reflects its own sharp studio environment. The cup also stands on
  the home page stage and is visible from the Command Center. The old "Reactor" trophies are kept
  behind `?reactor=1..4`.
- **Director's console in the Command Center** (`src/command/gear.js` `productionSwitcher`,
  `stations.js`, `screens.js`): a large production switcher with three rows of backlit bus keys
  (programme red / preview teal follow the live camera cuts), function keys and keypad on their own
  clocks, a T-bar that moves on mixes; a vectorscope and a waveform monitor; a bigger monitor wall. The
  overview camera now sits at the director's seat. On wide screens the heading moved to the top left so
  it no longer covers the console.
- **Shallow focus** on the tournament page (full-profile desktops only): the stage stays sharp, the far
  hall softens. White light bars on both ends of every tournament desk.
- Home page: "The prize" glass pane rests higher and to the side so the real cup shows.
- Fixed: the team-view hint text had taken the paragraph's size.

## 2.1 — quality pass, 19 Dec  (`f952ac6` … `a5fa16e`)

- Crisper LED text: white content on the overhead screens, ticker and stage band is capped below the
  glow threshold so letters keep hard edges (`ledMaterial({ clamp })`).
- The ring around the arena became a broadcast display: coloured panels (blue / violet / magenta /
  cyan), a gold trophy and rank chevrons between messages, frame lines, an occasional light sweep.
- Fuller stands: the upper tier faintly lit, phone camera flashes on independent clocks, warm aisle
  step lights, light lines at the top of the building. Drawn with the crowd: no extra cost.
- **Team-to-team navigation** on the tournament page: Prev / Next buttons named after the neighbouring
  teams, arrow keys, scroll (one gesture = one team), swipe; goes all the way round and wraps.

## 2.0 — 13–14 Dec  (`3ac6059` … `543887d`, approved as the 2.1 starting point)

- **Event flow on the home page:** the stops became The prize / The players / The backers / Want in?
  (it used to pitch web design and marketing). "Want in?" has Request an invite and Become a sponsor
  (email). Banner ring: HIGHER RANK · ZERO BUILD · DUOS · INVITE ONLY · SPONSOR SLOTS OPEN.
- Intro: the "Enter the Arena" button and the crowd sound were removed (people said it broke the flow);
  the walkout video now plays by itself, silent, on the first visit of a session.
- Sponsor slots: `src/sponsors.js` feeds the home "backers" pane, the Command Center Sponsors brief and
  a sponsor plate cycling on the booth's programme monitor. Higher Rank presenting; clan partner and
  esports partner "To be announced"; two local "Sponsor slot open".
- Command Center cleanup: camera pulled back, smaller heading, desk labels only on hover, desks renamed
  Broadcast / Sponsors / Run of show with short briefs. Then **look-around** (view follows the mouse /
  a finger drag) and **walk-through** (scroll / swipe / arrow keys glide desk to desk; one gesture = one step).
- Stage: rounded metal lip with an LED channel underneath and light spilling onto the step and floor;
  soft contact shadows under every desk and chair; a pool of light in front of each tournament station.
- A realism test (offline path-traced render of the booth, tools in `arena/tools/lab/realism/`) showed
  that shapes, surfaces and grounding matter more than lighting alone; that guided 2.x and 3.0.

## 1.0 — approved 13 Dec  (`eb1f606`)

Built 26 Nov – 13 Dec:
- **The Arena** home page: round esports stage under a centre-hung halo of LED screens, lighting truss
  with moving beams, reflective floor, a bowl of crowd lights; scrolling moves the camera while glass
  panes swing through the frame. Glass nav and buttons; 3D HIGHER RANK title with a light sweep.
  Device profiles (full / light for built-in graphics / phone), frame-rate governor, poster fallback,
  reduced motion.
- **Tournament page** (from 3 Dec): click to zoom into the centre stage, a grid for ten teams of two,
  each card tied to its chairs, a trophy in the middle, electric sparks by the monitors and chairs,
  "Drop in" burst. Teams 1–4 confirmed.
- **Walkout intro** (8–9 Dec): a title-fight style walk into the arena, pre-rendered as video (PC and
  phone cuts).
- **Command Center** (9–12 Dec): the production booth above the arena — consoles, cameras, live feeds of
  the arena on a monitor wall, streaming and producer desks; click a workstation to zoom in and read a
  brief. Reached from the home page by a fly-up transition.
- Organic pass, step 1 (12 Dec): "light seam" buttons (words on a line of light, frosted glass rises on
  hover), the Reactor trophy, fractal branching lightning, deeper headings and seat plates.

---

## Branch log for this repository

- `main` — version 3.0 as handed over on 21 Dec 2026. Keep it unchanged.
- (add your branches below, newest first, with what changed and what you checked)
