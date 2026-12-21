# WanderHub workflow in Wanderer: what to copy, change and adapt

Date: 2026-12-21. Source: WanderHub `01bf92e` (documents and source read; app not run). This replaces the earlier assessment and Creative Studio plan.

## 1. The rule

- **Copy** WanderHub's workflow: its steps, screens, order, gates and controls.
- **Change** only what depends on uploaded pictures.
- **Adapt** it to Wanderer: three.js creates the scenes, and generated, rigged characters act in them.

Keyframes are not used. **Scene Keyframes** is replaced by **Scene Build**, where three.js creates the scene. Scene References, Scene Editor and Scene Preview are kept.

Legend: **Copy** = same behaviour. **Adapt** = same purpose, built for three.js. **Drop** = not brought over. **New** = Wanderer needs it, WanderHub does not have it.

## 2. The workflow

```
Creative Studio  →  Scene Production  →  Video Production  →  Publish & Export
 6 tabs              4 tabs               play, approve       render, publishing
                                                                   kit
```

| Step | Unlocks when | Done when |
|---|---|---|
| 1 Creative Studio | always | creative plan approved |
| 2 Scene Production | plan approved | every scene approved |
| 3 Video Production | all scenes approved | composition approved |
| 4 Publish & Export | composition approved | video rendered |

Steps stay open for viewing; only actions are blocked, with the reason shown beside them.

## 3. Shared layout

| WanderHub element | Decision | In Wanderer |
|---|---|---|
| Four step pills with tick and lock | Copy | Replaces the six numbered cards |
| Header: back, title, content type and ratio, "Saved locally" | Adapt | Keeps the Save button: a new project stays unsaved until you generate or save |
| Scene list on the left: number, length, status, progress | Adapt | Scenes only, no shot rows |
| Bottom bar: step, status, Back, main action, Continue | Copy | New |
| Job queue dropdown, progress, notifications | Copy | Restyle what exists |
| Dark purple look | Copy | Added as the default theme; your other themes stay |

## 4. Step 1: Creative Studio

One tab bar, in this order. Each tab has its own main button in the bottom bar.

### 4.1 Research & Ideas

| Item | Decision | Detail |
|---|---|---|
| Content type: short story, factual, series | Copy | Series means "ends open for another episode"; no series bible |
| Project title (optional) | Copy | An untitled project is named from the story |
| Concept / premise | Copy | Today's Premise & production notes |
| Genre, language, aspect ratio | Copy | |
| Length | Copy | 5–600 seconds. Wanderer has no such field today, so a premise without timings plans 9 seconds |
| Number of scenes (auto or fixed) | Copy | |
| Shots per scene | Drop | No shots |
| Visual theme, atmosphere, rendering style | Adapt | Wanderer's six artwork styles, plus optional atmosphere text |
| Production quality target, visual production mode, image budget | Drop | Meaningful only for generated pictures |
| Workflow mode: automatic, guided, manual | Adapt | Guided only at first: you click each generate and approve |
| Advanced brief: Story, Script, Visual, Animation, Audio preferences and presets | Copy | Animation options limited to what the engine does |
| Research mode and sources | Adapt | Reuse Wanderer's research planning and Story Discovery |

### 4.2 Script Writing

| Item | Decision | Detail |
|---|---|---|
| Generate script, or start a manual draft | Copy | One AI request returns title, logline, story arc, characters, places, objects and scenes |
| Edit narration and dialogue per scene | Copy | |
| Add, delete, reorder, duplicate scenes; undo and redo | Copy | |
| Approve script | Copy | Editing afterwards marks only the changed scenes outdated |
| Saved versions and restore | Copy | Uses Wanderer's revision history |
| "Cannot be drawn" list | New | Flags what the engine cannot do, before you approve |

### 4.3 Visual Identity

This tab is where WanderHub's text descriptions become three.js designs. Scene References then shows those designs per scene, generates any still missing, and approves them.

| Item | Decision | Detail |
|---|---|---|
| Art direction: palette, lighting, contrast, composition, restrictions | Adapt | Sent with every design request |
| Character profiles | Adapt | Type, gender, age, body, face, hair, clothing, accessories and personality, all used to generate the character |
| Environment profiles | Adapt | A built-in setting plus drawn models, weather effect, time of day |
| Object profiles | Adapt | Drawn models with colours and size |
| Positive and negative prompts, reference conditioning | Drop | For image models |
| Lock and unlock a design | Copy | A locked design is never regenerated |
| Refine with AI, restore an earlier version | Copy | Keeps the last five designs |

### 4.4 Scene & Shot Planning

| Item | Decision | Detail |
|---|---|---|
| Plan one scene at a time, or all missing | Copy | One job per scene; a failure leaves finished scenes alone |
| Shot list | Drop | A scene is one continuous take |
| Per scene: cast on stage, positions, movements, camera, effects, props | Adapt | The AI returns movements and timing only; cast, place and spoken text are copied from the earlier tabs, so they cannot drift |
| Scene preview | Adapt | Live three.js preview, since there are no keyframes to inspect |
| Refine with instruction, regenerate, edit by hand | Copy | |

This replaces the current Storyboard stage.

### 4.5 Speech & Timing

| Item | Decision | Detail |
|---|---|---|
| Words per second per line, overflow warnings | Copy | Warn above 3.5, block above 5.5 |
| Rebalance timing without AI | Copy | Never rewrites your words |
| Lengthen the video without AI | Copy | |

### 4.6 Review & Approval

| Item | Decision | Detail |
|---|---|---|
| Readiness checklist with a link to each problem | Copy | |
| Statuses: Not started, In progress, Needs attention, Ready, Approved, Outdated | Copy | Shown on each tab |
| Image production estimates | Drop | |
| Approve and continue | Copy | Creates the approved storyboard that later steps read |

## 5. Step 2: Scene Production

Four tabs for the selected scene, as in WanderHub, each showing its progress:

| Tab | Card shows | Replaces in WanderHub |
|---|---|---|
| 1 Scene References | 3/3 approved | same |
| 2 Scene Build | built or not built | Scene Keyframes |
| 3 Scene Editor | audio cues ready | same |
| 4 Scene Preview | approved or not | same (no shots, so per scene) |

The scene list on the left and the bottom bar stay on all four.

### 5.1 Scene References

| WanderHub | Decision | With three.js |
|---|---|---|
| Counters: missing, outdated, needs approval, failed, approved | Copy | |
| This scene or whole project; characters, places, objects | Copy | Adds effects |
| "Make pictures with an external AI": copy prompts | Adapt | **Generate missing** and **Generate all** |
| Upload pictures, batch upload | Drop | |
| Card: large picture, inspect prompt, generate another | Adapt | Live three.js preview, **Copy prompt**, **Regenerate** |
| History and compare versions | Copy | |
| Approve each card | Copy | A changed design becomes outdated |
| AI artwork review of pictures | Drop | |
| Edit Shot Plan link | Adapt | Link back to Scene Planning |

**Everything is generated here, nothing is a fixed drawing.** Characters, places, objects and effects are each designed by the AI as three.js shapes.

A character is generated as separate parts: head, hair, face, eyes, mouth, torso and clothing, upper and lower arms, hands, legs and feet. So body shape, gender, age and clothes all come from your story.

The only thing built into the app is the **movement**: the skeleton that walks, waves, sits, blinks and talks, with each generated part attached to it. Approving a character locks that design for every scene.

**Full rigging.** Every character comes fully rigged, so any movement works on any character of the same type. Each card has a movement test before you approve.

Each character states what it is, and is rigged to match:

| Type | Examples | Joints | Built-in movements |
|---|---|---|---|
| Human | Ading, her mother | neck, back, shoulders, elbows, wrists, fingers, hips, knees, ankles, plus eyes, brows and mouth | walk, run, sit, stand, wave, point, carry |
| Four-legged | dog, cat, carabao | neck, back, four legs, tail, ears, jaw | walk, run, sit, lie, wag |
| Bird | chicken, maya | neck, wings, two legs, tail, beak | hop, walk, peck, fly |
| Fish | tilapia, bangus | body segments, fins, tail | swim, turn |
| Legless | snake, eel | a chain of body segments | slither, coil |
| Custom | a creature from the story | joints the AI defines | movements the AI generates |

The AI sets the type from the story; you can change it before approving. An animal the list does not cover uses **Custom**, which is the least predictable.

**Adding movements.** The built-in ones (walk, run, sit, wave and so on) are a starting set, not the limit. When a story needs another, such as lighting a lamp or casting a net, the AI generates it as joint positions over time, data and not code. You preview it, approve it, and it is saved for reuse in any scene and project.

A movement is made for one character type: a dog's run does not fit a bird.

### 5.2 Scene Build (instead of Keyframes)

| Item | Detail |
|---|---|
| **Generate scene** | Puts the approved characters, place and objects on stage and animates the planned movements with three.js |
| **Use planned scene** | Builds it without AI |
| Regenerate or refine with an instruction | Earlier versions are kept |
| Result | A playable scene, not a set of still frames |

### 5.3 Scene Editor

| Tab | Decision | Detail |
|---|---|---|
| Motion & Animation | Adapt | Edit movements, timing, positions and camera |
| Audio & Effects | Copy | Attach narration and dialogue recordings, music, weather effects (no voice generation exists yet, see 12) |
| Captions & Caption Styles | Copy | |

Wanderer already has a scene editor, which is reused.

### 5.4 Scene Preview

Play the whole scene, see the checks and blockers with links, then **Approve scene**. Any later change to the scene withdraws its approval.

## 6. Step 3: Video Production

| Item | Decision | Detail |
|---|---|---|
| Scene order and full playback | Copy | |
| Readiness: timing, audio, captions | Copy | |
| Approve composition, withdraw approval | Copy | |
| Music across the whole video | Copy | Scene audio and captions come from Scene Editor and are not generated again |
| Transitions, titles, intro and outro | Drop for now | |

## 7. Step 4: Publish & Export

| Item | Decision | Detail |
|---|---|---|
| Resolution, frame rate, captions (burned in, SRT file, off) | Copy | Keeps 30 and 60 fps |
| Quality: draft, cinematic, high | Copy | New in Wanderer |
| Whole project or one scene | Copy | |
| Progress, cancel, retry, export history, output checks, downloads | Copy | Mostly present; SRT download is new |
| Publishing kit: title, description, hashtags, thumbnail, YouTube, TikTok, Facebook, Instagram text | Copy | Built from the plan without AI; nothing is posted anywhere |

## 8. What must change underneath for three.js

### 8.1 Saved project

| Field | Holds |
|---|---|
| `brief` | content type, length, preferences |
| `story` | approved script: characters, places, objects, scenes and lines |
| `cast`, `places`, `models` | the designs; `models` already exists |
| `movements` | added movements, reusable across projects |
| `designHistory`, `locks` | earlier and locked designs |
| `scenes` | planned scenes, as today |
| `storyboard`, `references` | approval snapshots, as today |
| `composition`, `publishing` | composition approval and publishing kit |

Existing projects open unchanged; the new fields start empty, and a script can be built from their scenes.

### 8.2 AI requests

| Request | When | Returns |
|---|---|---|
| Script | Script Writing | story only |
| Design | Visual Identity, Scene References | rigged character parts and shape data |
| Movement | Scene References, Scene Editor | joint positions over time |
| Scene plan | Scene Planning, one per scene | movements, camera, timings |

All run as jobs with progress and notifications, through your configured Claude or Codex route. The AI returns data, never code.

### 8.3 Engine work

Stories need things the engine cannot do yet. Without these, the workflow is copied but the pictures stay limited.

| Gap | Example from your story | Change |
|---|---|---|
| Characters hold only a bag | Ading carries the lamp | Attach any model to a hand |
| Models stay still | Boats bobbing | Movements: bob, sway, move, flicker |
| Faces cannot be hidden | The mother unseen | Back-facing and silhouette poses |
| Glow is not controllable | Lamp the only warm colour | Per-scene grayscale that spares glowing shapes |
| No passing of time | Forty nights | Repeat a model in a row, fading in |

## 9. Build order

Each phase is its own branch, tested, with a rendered check, and merged only when you say so.

| Phase | Delivers | You can check |
|---|---|---|
| 0 | One real AI generation of your story; AI-designed, fully rigged human characters of any gender and age; plain stage setting | You judge the three.js quality before more is built |
| 1 | Layout: four steps, scene list, bottom bar; current screens moved in | Every existing project still previews and exports |
| 2 | Research & Ideas and Script Writing | A premise becomes an editable, approved script |
| 3 | Visual Identity with three.js | Characters, pier and lamp drawn and regenerated |
| 4 | Scene Planning, Speech & Timing, Review & Approval | Scenes planned one by one; Storyboard removed |
| 5 | Scene Production: all four tabs, new movements, animal rigs | Scenes generated, edited, given audio and approved |
| 6 | Video Production | Composition approved |
| 7 | Publish & Export | MP4, SRT and publishing text |
| 8 | Engine work from 8.3 | Your lamp story looks as written |

Phase 8 can move earlier if the story's look matters more than the workflow.

**Finished when:** your Navotas story goes from premise to exported video using only these four steps, and the video has been watched.

## 10. Risks

- Full rigs, finger joints and animal types are far more work than today's stick figure, and phase 0 is the largest risk.
- Three.js designs are flat shapes; quality depends on the model, and no real generation has been run yet.
- Copying means rebuilding: WanderHub is TypeScript built around pictures and shots, Wanderer is JSX built around scenes.
- More steps mean more clicks and more AI requests than today's single button.
- Removing Storyboard and adding approval to Creative Studio reverses two earlier choices of yours.

## 11. Decisions for you

| Question | Proposed |
|---|---|
| Shots inside scenes? | No. Adding them changes the data, prompts and renderer |
| Engine work: after the workflow, or first? | After |
| Dark purple as the default look? | Yes |

## 12. Gaps found on review

Checked against Wanderer's code. These were missing from sections 1–11.

### 12.1 Would spoil the result

| Gap | What happens | Fix | Phase |
|---|---|---|---|
| Characters are not generated | The figure is fixed in code: a boy, or an old man with a moustache | No fixed drawing: Scene References generates the whole character (see 5.1) | 0 |
| Built-in backdrop shows behind drawn places | A pier still has village ground under it | A plain "stage" setting with sky and ground colours only | 0 |
| No voice generation | Speech is captions only unless you attach recordings | Decide: recordings only, or add a local voice engine as its own phase | decision |
| Three.js quality never tested with a real AI | The workflow could be built on drawings you dislike | Run one real generation first | 0 |

### 12.2 Missing from the plan

| Gap | Needed | Phase |
|---|---|---|
| Characters stand only on the ground line | Height and depth positions, for seats, a jeepney or a pier deck | 0 or 8 |
| Camera ignores drawn models and ratio | Frame large models in 9:16, 16:9 and 1:1 | 3 |
| Old projects and stage numbers | Convert saved stages, keep existing approvals, tested on a copy of your workspace | 1 |
| What withdraws which approval | A table: script, design, scene, audio and caption changes, each with what becomes outdated | 2 |
| Project size | Designs and history count against the 2 MB save limit and the 120,000-character AI request limit; store history separately and send only what a request needs | 3 |
| AI settings for new requests | Script, design and scene plan each need a model and reasoning choice in Settings | 2 |
| Batch generation | Confirm with a count before Generate all; cancel the remaining jobs; show rate-limit failures per item | 5 |
| Sidebar and other pages | Keep your current pages; Story Discovery fills the Research & Ideas tab | 2 |
| Publishing thumbnail | Wanderer has no pictures to pick, so capture a frame from the video | 7 |
| Screen tests | The browser check already fails on one old assertion; fix it before the layout changes | 1 |
| Clicking a step marks "Unsaved edits" | Existing bug, fix with the new step bar | 1 |

### 12.3 Still left out on purpose

Shots, Series, sound-effect library, transitions and titles.
