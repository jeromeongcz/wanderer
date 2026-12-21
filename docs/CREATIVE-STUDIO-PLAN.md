# Creative Studio plan

Status: decided and implemented on feature/stage-plan-implementation. Decisions: storyboard regenerate changes only planned actions; the preview lives only in Scene Production; scene approval lives only in Scene Production.

## Goal

Split the workflow so each stage has one job:

| Stage | Job | Approves |
|---|---|---|
| Creative Studio | Generate the whole project plan from the inputs | Nothing |
| Storyboard | Review the scene sequence; regenerate or refine one scene at a time | Each scene, and the storyboard as a whole |
| Scene Production | Generate and edit a scene's characters, environment, actions and audio | Produced scene, for render |

## 1. Creative Studio

Inputs: title, genre, language, aspect ratio, frame rate, artwork style, premise.

- One action, **Generate Creative Plan**, creates the whole plan as a candidate: story and narration, cast, environments, camera, number of scenes and durations, actions and speech cues.
- Review the candidate, then apply it. Applying saves the draft.
- No creative-plan approval. Drafts stay unsaved until the first generation or an explicit save (already implemented).
- Remove nothing else. Copy/import tools are already removed.

## 2. Storyboard

- **No preview.** Remove the scene preview canvas and timeline from this stage. Keep the scene sequence list and the text plan for the selected scene (environment, camera, effect, duration, cast, actions, narration).
- **Per-scene controls:**
  - **Regenerate scene**: produce a new plan for the selected scene.
  - **Refine scene**: revise the selected scene from a short instruction.
  - Both produce a candidate for review. Applying one invalidates that scene's approval.
- **Approval:**
  - Scene approval is **not** here. Per-scene approval is in Scene Production (decided).
  - Approve the storyboard when all scenes are approved. This is the only approval gate for production (already the case).
- The editor embedded here since the last change moves back to Scene Production.

## 3. Scene Production

- **Generate Scene** creates the scene's characters, environment, actions and audio from the approved storyboard scene (existing behaviour).
- Manual tabs stay here: Actions, Characters, Environment and Audio, with the preview and timeline.
- **Approve scene** lives here (decided). It marks the produced scene ready for render, and is the only per-scene approval.

## Implementation outline

1. **Storyboard:** remove the preview and timeline; add per-scene Regenerate and Refine buttons. No per-scene approval is added here.
2. **Server:** allow a scoped regenerate or refine for one storyboard scene (reuse the scoped `scene-direction` generation); invalidate only that scene's storyboard approval when it is applied; keep the existing validation that rejects changes to title, duration, location, cast identity and narration for Scene Production generation.
3. **Scene Production:** move the editor back out of Storyboard; keep Generate Scene and the manual tabs.
4. **Tests:** scene approval only in Scene Production; scoped regenerate and refine apply only to that scene; Scene Production generation still uses the approved snapshot; browser check for the new stage layout.
5. **Docs:** update README and PROGRESS.md.

## Open questions

1. **Storyboard regenerate and the snapshot.** The current Scene Production check rejects a generated scene that changes its location, duration, cast identity or narration. Should a storyboard regenerate be allowed to change those (the storyboard becomes the place to change the plan), or should it only change the beats (actions and timing)?
2. **Scene approval (decided):** Scene Production owns per-scene approval. The storyboard keeps only whole-storyboard approval.
3. **Preview location.** Should the preview move to Scene Production only (current editor), or be removed from the product entirely until it can be shown in a way you want?
