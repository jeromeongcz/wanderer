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
