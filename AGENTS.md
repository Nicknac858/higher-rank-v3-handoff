# Rules for AI assistants working in this repository

Read `HANDOFF.md` first. Then:

1. **Keep `main` as version 3.0.** Do all work on a new branch (for example `astra/review` or
   `astra/<topic>`). Never rewrite or force-push `main`.
2. **Write patch notes.** Add each change to `CHANGELOG.md` under a new heading for your branch:
   what changed, which files, why, and what you checked. Small commits with clear messages.
3. **Do not deploy** to the live site (`higher-rank-tournament.vercel.app`) or connect this repository
   to its Vercel project. If you want a preview, use a separate, new preview project.
4. **Owner's standing rules** (they apply to every change):
   - No sound anywhere. No "enter" button or gate before the home page; the intro plays by itself.
   - The tournament stage must keep: zoom into the centre stage, every team card tied to its chairs,
     the trophy in the middle, team-to-team navigation.
   - Do not invent sponsors, clients, players, results, prize amounts or dates. Use the sponsor list in
     `arena/src/sponsors.js`; open slots stay marked as open.
   - No Fortnite / Epic Games footage, logos or rank emblems (rights not cleared).
   - It must stay crisp and fast. Targets: a decent work PC with built-in Intel graphics ("light"
     profile), a gaming PC, and a newer phone (the owner tests on a Samsung S23 Ultra). Do not make the
     site heavier without saying what it costs.
   - Motion should feel organic: no visible loops or repeats.
   - The owner dislikes dark, washed-out, faded or blurry looks. He wants it "crispy" and closer to
     real, not cartoon-like.
5. **Run the checks** in `HANDOFF.md` ("Checking your work") before you call something done, and say
   which ones you ran.
