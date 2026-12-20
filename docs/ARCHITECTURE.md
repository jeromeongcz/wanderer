# Architecture
- app/shared/domain.mjs: bounded structured project/scene/character/action/cue schema, channel conflict and motion distance checks, frame duration, audio readiness.
- engine/camera.mjs: safe route-aware framing and fixed static camera. engine/motion.mjs: deterministic movement with world-space contact schedule, easing and IK. engine/rig.mjs: shared pose geometry. engine/art.jsx and engine/bold-art.jsx: independent artwork and layered scenery using that same rig.
- app/shared/art-styles.mjs: renderer-supported project style registry, legacy fallback and creative direction. New projects choose Bold Line; missing historical style means Soft Illustration. Style changes invalidate visual approvals; immutable render snapshots and exports retain their style.
- remotion/film.jsx: single shared composition for browser player and renderer. Per-frame pose, camera, effects, captions, audio. Audio cue asset references resolved locally.
- app/server/store.mjs: SQLite transactional revisions; independent documents, preferences, jobs and notices. Separate workspace and activity events; activity refresh returns compact job summaries, and job details load on demand. History is paginated; all active jobs remain visible.
- app/server/index.mjs: loopback-only API, host/origin and mutation marker checks, bounded upload and MIME probe, ranged media serving, explicit approval, immutable job snapshots.
- app/server/jobs.mjs: one render and one AI job lane, cancellation, terminal state/notification, no unlimited retry. On restart previously active jobs become interrupted; explicit retry only.
- app/server/render-worker.mjs: isolated render process, scoped asset staging, Remotion bundle, genuine frame progress, temporary output then FFprobe validation and atomic rename.
- Provider integrations select actual catalog models and supported reasoning, fail closed, never run generated code. AI plan candidates require review and current revision. Scoped scene work returns exactly one scene and keeps other scenes intact.
- App is single-user local-first. Not designed for public ingress, shared user accounts or untrusted AI-generated scripts.

- app/shared/candidates.mjs: scope-preserving candidate reconciliation, current/proposed changes and selective acceptance. app/client/workspace-state.mjs: asynchronous save/upload reconciliation.
- app/server/workspace-lock.mjs, media-validation.mjs and render-validation.mjs: workspace ownership, audio signatures/demuxer allowlist and decoded-frame output verification.
