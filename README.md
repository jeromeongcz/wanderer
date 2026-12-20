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
- Creative Studio: draft script, choose format, FPS, language and genre, generate or manually import structured plans, review and approve.
- Scene Production: cast, reusable character templates, motion presets, camera, background, effects, real-time player and action timeline. Each scene can be approved individually.
- Audio & Composition: upload verified audio, attach narration/dialogue to cues, music bed, relative volume, captions (phrase, estimated word timing or off). Basic amplitude-driven mouth animation when recording is attached.
- Preview & Export: render single scene or whole project, draft or approved. Queue, notifications, progress and MP4 download included. Project history and independent library persist across restarts.

The included story has caption-only dialogue: no synthesized or cloned voices are included. Import your own authorized voices for actual speech. The original included ambience/music is local. Automatic voice generation, phoneme lip-sync, forced alignment and media-based Story DNA are later work, not pretend features.

## AI (optional)

Use Settings → AI Providers to discover models, choose default and per-process routes and supported reasoning. Codex uses the signed-in Codex CLI; Claude Code requires its optional official Agent SDK installed locally and a signed-in CLI. OpenRouter Free requires OPENROUTER_API_KEY in the server environment and verifies free model prices before requests. No paid fallback and no copied credentials. No AI call from the renderer. Each AI generation is explicitly confirmed and saved as a candidate; apply it deliberately. Story Discovery manual JSON import works without an AI provider. Claude research exposes only returned search URLs, marked unchecked; source links are not factual verification. Do not deploy the credential-bearing local server to the public internet.

## Development

```sh
npm test
npm run build
npm run benchmark                           # nine-second sample
npm run benchmark -- --story story.mp4       # six-scene, 60-second benchmark
node tests/smoke-server.mjs                  # integration test: real render
```

Environment variables: WANDERER_STUDIO_PORT, WANDERER_STUDIO_DATA, WANDERER_RENDER_CONCURRENCY (1–4), WANDERER_CHROME_PATH, WANDERER_GL (default swangle), WANDERER_FFMPEG, WANDERER_FFPROBE. For browser test, set SMOKE_CHROME to a compatible Chromium executable, optional SMOKE_SCREENSHOT, SMOKE_EDITOR_SCREENSHOT and SMOKE_MOBILE_SCREENSHOT output filenames. The smoke tests launch temporary loopback servers and isolated workspaces.

See [architecture](docs/ARCHITECTURE.md), [port manifest](docs/PORT-MANIFEST.md) and [progress and limitations](PROGRESS.md). Review Remotion's current licensing terms for your intended production deployment.
