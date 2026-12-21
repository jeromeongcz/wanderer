# Implementation status — 2026-12-20
## Completed first functional milestone
- Standalone repository baseline and feature branch; Node 24, SQLite, React, esbuild, Three.js, Remotion Player and renderer.
- Four-stage project workflow, persistent version history, per-scene approval, structured AI candidates, manual mode.
- Frame-deterministic walk/run with world-space feet, two-bone IK, idle, gestures, expression, blinking, dialogue mouth motion, simple weather and layered settings.
- Character reuse, timeline, audio upload/probe, cues, builtin audio, phrase and estimated-word captions, preview/render job.
- Persistent notifications, queue and stage progress, default/per-process AI routes, appearance preferences, discovery conversations, saved stories and text-based DNA profiles.
- No changes to WanderHub; no merge into Wanderer's main beyond initial empty-repository guidelines commit.
## Verified
- Build succeeds with pinned pre-existing dependency tree.
- Desktop browser smoke passed: dashboard, ThreeCanvas player, light theme and mobile layout without horizontal overflow.
- Twelve automated domain and storage tests pass, including foot contact, overlap validation, revision conflict, history, restart recovery, provider free-price check.
- Integration test succeeded: create/edit/approve, import audio, notifications, range serving, fail-closed provider routes and actual queue render. Sample H264/AAC, 720×1280, 60 fps, 540 frames, 9.003 seconds.
- Six-scene benchmark rendered successfully: H264/AAC, 720×1280, 30 fps, 1800 frames, 60.011 seconds, 9.54 MB; render wall time 106.7 seconds in Linux software GL.
## Release gates not yet satisfied
- No native Windows/macOS runtime or performance verification, fresh network install or live provider account test in this environment.
- JS/JSX + esbuild instead of a full TypeScript/Vite migration. Two adapted UI components use TSX. Future stronger typing and linting.
- Speech is recorded/imported audio, basic mouth amplitude only. Automatic TTS/voice cloning, phoneme alignment and measured word timings are not included.
- Story DNA text profiles/manual analysis only; media ingestion/transcription, advanced research evidence review, asset/complete-workspace transfer UI and advanced asset versioning remain future work.
- Basic camera, procedural environments, action constraints, and a limited movement/gesture vocabulary; no claim of complete production-motion coverage.
- Draft PR intentionally remains unmerged pending review. No provider keys or large model downloads.

## 2026-12-21 — Full review follow-up
- Addressed the 9 P1 and 15 P2 findings and the 5 P3 categories with targeted fixes; see
  [review-fix matrix](docs/REVIEW-FIXES.md) for exact scope and outstanding broader release gates.
- Safer concurrent saves, scoped candidates, selective acceptance, approval invalidation, quota holds,
  old-job recovery and cue-safe uploads. New workspace schema retains history, resets legacy approvals
  and guards concurrent server access. See README for backup and restore.
- Camera, movement, gesture and speech timing corrections; real measured export validation.
- 26 tests passed; API smoke + real 9-second output (720×1280, H.264/AAC, 60 FPS, 540 frames,
  9.003 seconds); delayed-save and character-template browser regressions plus light/mobile checks passed.
- No merge, provider inference, package upgrades, model downloads, or WanderHub changes.

## 2026-12-21 — Artwork style presets
- Added two distinct, actual renderer presets: Bold Line Stickman (new-project default) and
  Soft Illustrated Stickman (existing-project fallback). Project-level visual selector in
  Create Video and Creative Studio, live comparison in Motion Library, export history labels
  and real rendered thumbnails. All four environment presets are implemented in both styles.
- Shared deterministic rig geometry, motion, camera and audio; no external artwork model
  or new dependency. Style changes require reviewing creative and scene approvals again,
  without changing scripts, actors, actions or audio. Old revisions and exports stay intact.
- 30 automated tests passed, browser checks passed and both approved styles rendered via the
  API queue: 720×1280, 30 FPS, 240 frames each, H.264/AAC. Decoded frames differ; the village,
  room, forest and school scene frames were inspected. Native Windows/macOS and provider
  sessions were not re-tested.

## 2026-12-21 — Six-style artwork collection (PR #2 follow-up)
- Added Minimal Line, Hand-Drawn, Graphic Novel and Monochrome Stickman after reference
  concept review. Existing Bold Line and Soft Illustrated presets/defaults are retained.
- Three.js draws each preset with original deterministic geometry, distinct line weights,
  facial treatment, palettes, scenery and shading. Hand-Drawn includes stable locally
  generated paper grain; Monochrome keeps character colors grayscale with selective warm
  environmental lights. New styles are procedural approximations of the approved concept
  sheet, not imported picture assets or pixel-perfect reproductions.
- All six illustrated cards in Create Video, Creative Studio and Motion Library; mobile
  two-column layout, live motion preview and persisted project-wide style. Six consistent
  450×300 thumbnails captured directly from actual 16:9 renderer output; reproducible
  extraction script. No Internet artwork or extra dependencies.
- 31 automated tests and production build passed. Browser smoke verified all six thumbnail
  loads, style selection and save, six distinct live canvas pictures, mobile layout and
  existing regressions. Render queue exported all six styles, each with four environments,
  walking/running, waving, blinking, talking and rain; 1280×720, 30 FPS, 240 frames, H.264/AAC.
  Final decoded pictures were distinct and all 24 environment frames visually inspected.
  Native Windows/macOS were not retested; new-style portrait export not separately
  re-rendered in this pass (portrait previews exercised in browser). No merge or WanderHub changes.

## 2026-12-21 — Collapsible speech cue details
- Both Scene Production → Audio and Audio & Composition use accessible per-cue accordions.
  Collapsed cards show speaker, start/end/duration, a dialogue excerpt and recording status.
  Expand to edit narration, speaker, timing, gain, recording, upload/playback and remove.
  Expand all/collapse all controls and automatic expansion of newly added cues.
- Disclosure state is local to the mounted editor and scoped by scene. It does not change
  project data, approved content or revisions; collapsing unmounts playback but an in-flight
  recording upload still attaches to its original cue if the target is unchanged.
- Production build and 31 automated tests passed. Real browser regression verified collapse,
  expansion, bulk controls, no dirty state from toggles, editing and save, a short WAV upload
  while collapsed, playback control after re-expansion, adding/removing a cue and mobile
  layout in both audio views. API smoke and actual approved demo render passed (720×1280,
  60 FPS, 540 frames, H.264/AAC; caption-only demo). Native Windows/macOS not independently retested.
- No changes to the rendering schema, provider calls, dependencies or WanderHub.

## 2026-12-21 — AI story planning, Storyboard and Generate Scene
- Create Video saves a project draft and queues a single provider-confirmed initial plan from its premise, language, artwork and target duration. The plan covers original story/context, script, cast identity/appearance, supported environments, camera/effects, motion and narration/dialogue timing. Manual draft creation remains available.
- Creative Studio reviews the complete candidate with labeled research notes and live scene preview; acceptance saves a draft rather than auto-approving it. Added Storyboard after Creative Studio with scene sequence, playable selected-scene preview and cast/beat/timing details. Separate storyboard approval stores a server-owned reference snapshot. Story/layout changes invalidate it; production-only edits preserve it.
- Generate Scene in Scene Production uses that approved snapshot and the configured Scene Direction route. Scoped candidate review and atomic acceptance protect unrelated scenes, recordings and previous revisions. Changed location, duration, character appearance, cue identity/text and removed planned actions are rejected. Jobs, real progress, cancellation and notifications use the existing queue.
- 36 automated tests passed, including simulated initial and scene planning, source filtering, character consistency, approval and snapshot integrity, and research-provider fail-closed behavior. Production build, API smoke, desktop/mobile browser smoke and actual approved 9-second render passed (720×1280, 60 FPS, 540 frames, H.264/AAC; existing caption-only demo). No live AI request, paid inference or native Windows/macOS retest. Claude Code WebSearch is the only live-research integration currently supported; Codex/OpenRouter Free use premise-based development. Scenes use the existing procedural artwork and rig, not external generated media.
- Standalone Wanderer only. No WanderHub changes or merge to main.

## 2026-12-21 — Merge approval recorded
- The user explicitly approved merging the accumulated Wanderer work into `origin/main`, including merge commits `151ced0`, `1acec14`, `e1f6323` and squash commit `56d4123` (#4). The earlier "no merge to main" statements above describe the state before that approval.
- The approved work includes the AI story planning, the Storyboard after Creative Studio (approved as a separate snapshot) and scoped Generate Scene from #4 (`app/client/storyboard.jsx`, `app/server/initial-plan.mjs`).
- Status check: working tree clean, 36 automated tests passing. PR records and CI were not checked (`gh` not authenticated); native Windows/macOS and live provider tests remain unverified.

## 2026-12-21 — Creative Studio sidebar entry
- The sidebar item formerly labelled "Create Video" is now "Creative Studio". Outside a project it starts a blank project at the Creative Studio stage (one server record per click); inside an open project it shows that project's Creative Studio stage. The new-story form remains reachable from Home and Projects.
- Browser check: the nav assertion and the Open-card selector were corrected (the old selector matched no button). The check still fails at the delayed-save race assertion (`Save changes` expected enabled), which fails identically on `main`'s UI code, so it predates this change and is not yet resolved.

## 2026-12-21 — Creative Studio cleanup
- Removed the Initial story planning panel and the Scene overview list from Creative Studio. The Jobs popover still lists planning jobs and reviews their candidates; the Storyboard tab remains in the stepper.
- Creative direction: the AI process list now shows readable labels and a one-line description of the selected step, labelled "Planning step". Behaviour and routes are unchanged.
- Unit tests (36) and the build pass; a Chrome screenshot of the page was checked. The full browser smoke check still has the pre-existing delayed-save assertion failure.

## 2026-12-21 — Claude Code provider launch fix
- Windows npm installs Claude Code as a native `bin/claude.exe`; the launcher only accepted JavaScript entries and fell back to a PATH lookup that cannot spawn the `.cmd` shim, so the provider reported "Install the supported local provider CLI". It now launches the native entry from its own package folder, with a containment check. Covered by `tests/provider-launch.test.mjs`.
- Still open: the optional `@anthropic-ai/claude-agent-sdk` is not installed, so catalog and generation fail with "Install the optional Claude Agent SDK". It is not in package.json; adding it is a dependency decision.
- Resolved: `@anthropic-ai/claude-agent-sdk` 0.3.353 is now an exact optional dependency. Existing lockfile package versions are unchanged. Claude Code catalog discovery returns models on this machine; generation was not run, so no paid inference was made.

## 2026-12-21 — Generate Creative Plan
- Story & script has a Generate Creative Plan button that asks the configured Creative Plan route for one whole-project candidate (script, cast, environments, scene actions and speech timing). It uses the existing confirm, job and review flow; nothing is applied automatically.
- Creative direction no longer has a process dropdown. Copy creative prompt and Import project plan JSON remain. Scene-level refinements (character, environment, motion, audio) are no longer offered in the UI; they remain in the server.
- Unit tests (38) and the build pass; a Chrome check confirmed the button is present and disabled without a route.

## 2026-12-21 — Whole-plan generation from inputs
- Generate Creative Plan sends the title, premise, genre, language, aspect ratio, frame rate, artwork style and existing scenes, and asks for the full plan: story and narration, cast, environments, camera, scene count and durations, actions and speech cues. Aspect ratio and frame rate are fixed in the instruction.
- The Narration & dialogue script field is removed from Story & script. The old script is sent only for script refinement; narration and dialogue now live in scene speech cues.
- The button needs a premise. Existing candidate application is unchanged; a generated script, if returned, is stored but not shown.
- Unit tests (40) and the build pass; a Chrome check confirmed the field is gone and the button is disabled without a route.

## 2026-12-21 — Scene approvals and editing in Storyboard
- The Storyboard now hosts the full scene editor below the preview: Approve scene, Generate Scene when the storyboard is approved, and the Actions, Characters, Environment and Audio tabs with the timeline. It uses the same handlers as Scene Production.
- Scene Production still exists in the stepper and was not removed; its scene editor is the same component, so both views edit the same data.
- Unit tests (40) and the build pass; a Chrome check confirmed the editor, Approve scene and the Generate Scene controls render under the Storyboard.

## 2026-12-21 — Creative Studio layout and storyboard-only approval
- Creative direction now holds the premise (Premise & production notes) and Generate Creative Plan. Story & script keeps artwork, title, genre, language, aspect ratio and frame rate.
- Removed Copy creative prompt, Import project plan JSON, the Draft tag and the Approve creative plan button. Storyboard approval is now the only approval gate: it sets the project approved flag and no longer requires a prior creative approval. Scene approval and rendering follow that flag.
- The server still accepts scope creative for existing callers, but the UI no longer calls it.
- Unit tests (40) and the build pass; a Chrome check confirmed the new layout and that the old controls are gone.

## 2026-12-21 — Unsaved Creative Studio draft
- Creative Studio outside a project opens an unsaved blank draft. Nothing is written to the server until the plan is generated or the user saves explicitly; leaving an untouched draft leaves no record, and leaving an edited one asks to discard it.
- The draft header shows "Not saved yet"; History is disabled for unsaved drafts. Saving a draft creates the project once and adopts its server id and revision.
- Unit tests (40) and the build pass. A Chrome check confirmed that navigating away from a fresh draft leaves the project count unchanged, and that an explicit save creates exactly one project.

## 2026-12-21 — Storyboard regeneration and Scene Production split
- Storyboard shows each scene's plan with no preview. Per scene, **Regenerate** (and **Refine** with an instruction) produces a candidate that changes only that scene's planned actions; the storyboard snapshot is updated only after review. Applying a candidate marks that scene unapproved in Scene Production.
- Scene approval is in Scene Production only. The storyboard keeps whole-storyboard approval.
- Scene Production offers **Generate with AI** and **Use approved storyboard plan (no AI)**. The non-AI option sets the scene from the approved snapshot without calling a provider.
- Tests: 43 pass, including beats normalization, the duration guard and apply invalidation. Chrome check: Storyboard has no preview and shows Regenerate/Refine; Scene Production shows both generation options.
- Not verified: the AI regeneration itself (no provider route is configured here, and it may use paid inference).

## 2026-12-21 — References stage
- New stage after Storyboard: one reference per character, environment, object and effect in the approved storyboard. Scene Production, scene generation and scene approval need all of them approved, and a scene that drifts from them cannot be approved.
- Character looks can be edited or suggested by AI (Scene Direction route). Environments, objects and effects are the engine's built-in ones; no new artwork is generated.
- Tests: 45 pass. Chrome check: production blocked, five sample references approved, production opened. Design with AI has not been run against a provider.

## Three.js models (2026-12-21)

The creative plan can now define objects and settings as flat shape data (`project.models`, placed by `scene.props`), drawn with three.js. They appear in References, where Design with AI can redraw them. Models are static and cannot be held. Checked with rendered stills of a hand-written pier and lamp; no real AI generation or browser check of the References screen yet.

## Phase 0: generated characters (2026-12-21)

The creative plan now designs each character as shape data (`project.characters`) on the shared movement rig, and there is a plain `stage` setting. Two real claude-haiku-5-5 generations of the pier story completed (about 3.5 minutes each) and rendered frames were inspected. Not yet done: finger and wrist movement, a neck or back joint beyond the existing tilt, and a browser check of the References screen.
