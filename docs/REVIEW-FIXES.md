# Full review remediation — December 21, 2026

Follow-up to the original 29 code-review findings. This is a targeted reliability and quality
fix, not a new production feature roadmap. The branch remains separate from main.

| Finding | Remediation |
| --- | --- |
| P1-01 | Preserve new local edits during async save; update revision without replacing the draft, guard against navigation and stop chained actions when newer edits exist. |
| P1-02 | Server-controlled approvals, render revision and readiness checks, scope-aware invalidation. Upgrade retains history and requires old approvals to be reviewed anew. |
| P1-03 | Scope-specific AI candidate merges preserve unrelated cues, recordings and music; changed speech drops its stale recording. |
| P1-04 | Candidate diff, preview of selected changes, explicit checkbox acceptance and server-side revision/diff validation. Structural changes are accepted as one dependent group. |
| P1-05 | Restore missing character-template request import and exercise real dashboard save. |
| P1-06 | Atomic document mutation, revisions on edits and profile history; checked import targeted at its original conversation. |
| P1-07 | Queue holds already queued requests after quota error; retry is individually confirmed. Validate saved snapshot before dispatch. |
| P1-08 | Independent active-job query, restart recovery, global active deduplication. |
| P1-09 | Upload attaches to latest matching cue or unchanged music slot; unrelated edits kept. Import remains in asset library if target changed or user navigated. |
| P2-01 | Static camera remains fixed for the complete shot. |
| P2-02 | Route-aware framing and clamp moving cameras to current actor extents. |
| P2-03 | Eased facing during turns and directional walking instead of sudden flips. |
| P2-04 | Persistent sitting pose and eased stand transition; reject stand without prior sit. |
| P2-05 | Minimum durations and nonzero route validation; defensive zero-distance pose. |
| P2-06 | Gesture direction and intensity applied; hide direction/intensity inputs that do not apply. |
| P2-07 | Estimate caption-only speech fit, label fast recorded speech and validate actual recording length. This is not language-aware speech synthesis. |
| P2-08 | Block overlapping speech cues on the single speech/caption track. |
| P2-09 | Frame-aligned speech windows instead of a large duration tolerance. |
| P2-10 | Bound serialized prompts and reject oversize input instead of cutting JSON. |
| P2-11 | Malformed JSON-looking and malformed structured Discovery input returns a client error. |
| P2-12 | Cancel renderer through Remotion, bounded escalation and owned artifact cleanup; clean known failed/interrupted files on restart. |
| P2-13 | FFprobe verifies H.264, dimensions, decoded frame count, measured FPS, duration and expected AAC. |
| P2-14 | Separate lightweight activity updates, coalescing, ordered refresh and lazy candidate details. |
| P2-15 | Exact old revision retrieval; full export lookup; terminal job pagination. |
| P3-01 | Shared typed Job model restores the missing TSX import. Full repository TypeScript migration/type-check remains out of scope. |
| P3-02 | Extract candidate reconciliation/review, dialog, async state helpers, camera, media/output verification, workspace ownership. Existing large dashboard and API modules still merit future decomposition. |
| P3-03 | Remove unimplemented Story DNA AI route; ignore legacy unsupported override in settings. |
| P3-04 | Label dialog, trap focus, Escape dismissal, restore focus, mark active navigation/step and label collapsed nav. Full screen-reader audit remains pending. |
| P3-05 | Update README, architecture, progress, migration and backup guidance; preserve pinned dependency versions. Fresh upstream dependency and licensing audit remains pending. |

## Validation
- 26 tests passed on Linux using Node 24; includes mocked provider quota and renderer cancellation
  (no live calls), concurrency, candidate selections, approval, history, motion and media verification.
- esbuild production build passed.
- API smoke passed, including real imported MP3 and queue render. Measured 720×1280, 60 FPS,
  540 decoded frames, 9.003 s, H.264 / AAC. Contact sheet visually reviewed.
- Headless Chromium desktop + mobile browser smoke passed, including the delayed-save race and
  character-template action.
- Native Windows/macOS render, live provider auth/schema, actual in-flight browser cancellation and
  crash recovery under OS process termination, exhaustive accessibility audit and fresh dependency
  install are not asserted. Claude subscription check deliberately fails closed when account metadata
  is missing or unfamiliar. No new models, provider secrets, or paid calls were used.
