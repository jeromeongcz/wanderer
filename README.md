# Wanderer — Story Studio

Standalone, local-first web dashboard for original narrative animation: enhanced stickman artwork, planted-foot walk/run cycles, gestures, blinking, talking, flat layered environments and simple atmospheric effects. Three.js draws the artwork and Remotion renders the same frame-driven composition used by the preview. It is not WanderHub and does not use its database or assets.

## Start

Requirements: Node.js 24+, npm, FFmpeg and FFprobe on PATH, a supported desktop browser. Remotion uses Chromium for rendering; supply a compatible installed executable with WANDERER_CHROME_PATH or let Remotion manage it. No external image or video generation service is required. A CPU is sufficient for basic software rendering; the first render may be slower.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4319. The workspace starts with the editable **Coming home** demo. The local server binds to loopback intentionally; it is not a public/multi-user service. Data defaults to ~/.wanderer-animation-studio and is separate from WanderHub. Back up this directory with the studio stopped.

## Workflow

- Story Discovery: independent conversations, story cards, saved and refined versions, text-based Story DNA, manual import or configured AI route.
- Creative Studio (sidebar): starts a blank project at its Creative Studio stage; inside an open project it shows that project's Creative Studio stage. The new-story form (Projects or Home → **Create video**) still enters the title, premise, language, artwork and target duration. **Create project** saves a draft and queues a complete AI story plan through the selected Creative Plan route, after confirming the provider/model/reasoning. Manual drafts remain available.
- Creative Studio: review initial story research/development, script, cast appearance, environments, scene actions and speech timings; accept the complete AI candidate, edit as needed, then approve.
- Storyboard: ordered scenes with each scene's plan (cast, location, camera, effect, actions and speech timings). No preview here. Approve the storyboard to capture a saved reference. For each scene, **Regenerate** or **Refine** (with an instruction) rewrites only its planned actions for review; accepting it marks that scene for approval again in Scene Production.
- References: one reference per character, environment, object and effect (such as rain) in the approved storyboard, shown with the engine's own renderer. Change a character's look by hand or with **Design with AI**, then approve. A new look applies to every scene with that character. Scene Production stays closed until every reference is approved.
- Scene Production: the live preview and per-scene **Approve scene**. **Generate with AI** creates the selected approved storyboard scene through the Scene Direction route; **Use approved storyboard plan (no AI)** sets the scene to its approved plan without any AI call. Review the scoped draft before accepting; it preserves the scene title, location, duration, cast appearance, speech and planned actions. Manually adjust cast, templates, motion, camera, background, effects and timeline. Approve each scene individually.
- Audio & Composition: collapsible speech-cue cards with speaker, time range, recording status and dialogue preview; expand a cue to edit it or expand/collapse all cues. Upload verified audio, attach narration/dialogue to cues, music bed, relative volume, captions (phrase, estimated word timing or off). Basic amplitude-driven mouth animation when recording is attached.
- Preview & Export: render single scene or whole project, draft or approved. Queue, notifications, progress and MP4 download included. Project history and independent library persist across restarts.

Initial planning supports premise-based development with any configured provider. Live web research is available only when the configured Creative Plan route is Claude Code with its supported WebSearch adapter. Sources returned by search are retained but not independently verified; generated factual notes require review. Codex and OpenRouter Free use premise-based planning, not live research. No provider fallback, automatic approvals, generated-code execution or external artwork generation is implied. The existing rig, four environments and six artwork presets are the visual vocabulary. AI jobs use the existing progress, cancellation and notification system. Story or layout changes invalidate the approved storyboard; production edits preserve its original snapshot. Existing projects retain their previous stage IDs and content.

The included story has caption-only dialogue: no synthesized or cloned voices are included. Import your own authorized voices for actual speech. The original included ambience/music is local. Automatic voice generation, phoneme lip-sync, forced alignment and media-based Story DNA are later work, not pretend features.

## Artwork presets

Select a project-wide style in the new-story form or Creative Studio. **Bold Line Stickman**
has expressive round faces, heavier outlines and colorful flat backgrounds. **Soft
Illustrated Stickman** retains the original muted look. New blank projects default to
Bold Line; projects and exports without an explicit style retain Soft Illustration.
Four additional presets provide distinct art direction:
- **Minimal Line Stickman**: fine ink, small eyes, muted pastel settings.
- **Hand-Drawn Stickman**: irregular contours and a stable locally generated paper-grain tile.
- **Graphic Novel Stickman**: graphic shading and cinematic teal/ochre scenery.
- **Monochrome Stickman**: grayscale characters and settings with selective amber lights.

All six use the same motion rig and four environment presets. Each card thumbnail is an actual
frame from the shared renderer (not an image downloaded from the internet); use the illustrated
style picker in Motion Library to compare the motion before committing to a project look.

Changing a saved style requires creative and scene reapproval, but preserves the existing
script, actors, movements, camera, effects and audio. Review close character spacing when
switching to the larger round faces. The renderer reads the selected style from its immutable
revision, and export history records it. These are procedural artwork presets, not external
image-generation models.

## AI (optional)

Use Settings → AI Providers to discover models, choose default and per-process routes and supported reasoning. Codex uses the signed-in Codex CLI; Claude Code requires its optional official Agent SDK installed locally and a locally verified Pro or Max subscription. Unknown or metered account types fail closed. OpenRouter Free requires OPENROUTER_API_KEY in the server environment and verifies free model prices before requests. No paid fallback and no copied credentials. No AI call from the renderer. Each AI generation is explicitly confirmed and saved as a candidate; apply it deliberately. Story Discovery manual JSON import works without an AI provider. Claude research exposes only returned search URLs, marked unchecked; source links are not factual verification. Do not deploy the credential-bearing local server to the public internet.

## Development

```sh
npm test
npm run build
npm run benchmark                           # nine-second sample
npm run benchmark -- --story story.mp4       # six-scene, 60-second benchmark
node tests/smoke-server.mjs                  # API integration test
node tests/art-style-render.mjs              # actual MP4 for all six styles; optional STYLE_RENDER_OUTPUT directory and STYLE_RENDER_FORMAT=16:9
node scripts/style-thumbnails.mjs <directory> # regenerate thumbnails from the six 16:9 comparison MP4s
# Set SMOKE_RENDER=1 and SMOKE_OUTPUT to an output MP4 path for an actual queue render.
```

Environment variables: WANDERER_STUDIO_PORT, WANDERER_STUDIO_DATA, WANDERER_RENDER_CONCURRENCY (1–4), WANDERER_CHROME_PATH, WANDERER_GL (default swangle), WANDERER_FFMPEG, WANDERER_FFPROBE. For browser test, set SMOKE_CHROME to a compatible Chromium executable, optional SMOKE_SCREENSHOT, SMOKE_EDITOR_SCREENSHOT and SMOKE_MOBILE_SCREENSHOT output filenames. The smoke tests launch temporary loopback servers and isolated workspaces.

See [architecture](docs/ARCHITECTURE.md), [port manifest](docs/PORT-MANIFEST.md) and [progress and limitations](PROGRESS.md). Review Remotion's current licensing terms for your intended production deployment.

### Upgrade, backup and restore

Before upgrading an existing workspace, stop the studio and copy the **entire** workspace directory
(including the SQLite database, media and exports) to a separate safe location. The v2 schema
migration retains all old project revisions but creates an unapproved current revision for
legacy approved projects, because older API clients could bypass review. Reapprove the creative
plan and each scene after checking the preview. The app refuses a newer unsupported schema
and prevents a second server from opening the same workspace. Restore by stopping all studio
processes, keeping the current workspace as a separate backup, then copying the verified backup
directory into the configured data path. A pre-upgrade backup requires the matching application
version; do not downgrade against an already-migrated database. A full in-app backup/restore UI
and cross-platform restore exercise remain future work. See [review fixes](docs/REVIEW-FIXES.md).

Dependencies remain pinned to the tested lockfile. No dependency upgrade or new provider SDK
installation was attempted; a fresh package audit and upstream license review are release gates.
