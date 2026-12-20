# WanderHub feature adaptation
Source repository jeromeongcz/wanderhub, inspected at 01bf92ec0f2dc9207420152e86d990eeb4809b0a. Read-only reference. Wanderer uses separate data schemas, storage path and server port. Nothing in WanderHub is updated.
| Requested feature | Wanderer implementation |
| --- | --- |
| Notifications | SQLite notices from job transitions, persisted read state, unread badge, toast and job navigation |
| Jobs | SQLite queue/history, cancellation, queued render pause/resume, explicit retry, interrupted-work recovery |
| Progress bar | app/client/progress.tsx adapted from source progress component, true frame/upload counts or indeterminate |
| Appearance | app/client/appearance.tsx adapted from source settings, isolated browser storage |
| AI Provider settings | app/server/providers/adapters.mjs and provider-launch.mjs adapted from creative/providers.mjs and provider-launch.mjs; verified routing and live model discovery, settings UI written for Wanderer |
| Story Discovery | Behavioral adaptation: independent conversations, numbered story cards, manual/AI import, versions, saved story cards, text DNA, source provenance, create project |
No unrelated WanderHub production features or legacy image generation pipeline are carried over. Different dashboard layout and original project/rig data. No credentials, private local assets or data migration.
