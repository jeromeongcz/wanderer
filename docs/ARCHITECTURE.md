# Architecture
- app/shared/domain.mjs: bounded structured project/scene/character/action/cue schema, channel conflict and motion distance checks, frame duration, audio readiness.
- engine/motion.mjs: deterministic movement with world-space contact schedule, easing and IK. engine/art.jsx: original geometry and layered scenery.
- remotion/film.jsx: single shared composition for browser player and renderer. Per-frame pose, camera, effects, captions, audio. Audio cue asset references resolved locally.
- app/server/store.mjs: SQLite transactional revisions; independent documents, preferences, jobs and notices. Server-sent events trigger a state refresh; polling fallback.
- app/server/index.mjs: loopback-only API, host/origin and mutation marker checks, bounded upload and MIME probe, ranged media serving, explicit approval, immutable job snapshots.
- app/server/jobs.mjs: one render and one AI job lane, cancellation, terminal state/notification, no unlimited retry. On restart previously active jobs become interrupted; explicit retry only.
- app/server/render-worker.mjs: isolated render process, scoped asset staging, Remotion bundle, genuine frame progress, temporary output then FFprobe validation and atomic rename.
- Provider integrations select actual catalog models and supported reasoning, fail closed, never run generated code. AI plan candidates require review and current revision. Scoped scene work returns exactly one scene and keeps other scenes intact.
- App is single-user local-first. Not designed for public ingress, shared user accounts or untrusted AI-generated scripts.
