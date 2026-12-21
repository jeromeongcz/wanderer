# Creative Studio workflow plan

One job per stage. The stage split below is implemented; "Next work" lists what still needs doing.

```mermaid
flowchart LR
  A[1 Creative Studio<br/>plan everything] --> B[2 Storyboard<br/>approve the plan]
  B --> R[3 References<br/>lock cast, places, objects, effects]
  R --> C[4 Scene Production<br/>build and approve scenes]
  C --> D[5 Audio & Composition<br/>voices, music, captions]
  D --> E[6 Preview & Export<br/>render MP4]
  B -. regenerate or refine actions .-> B
  C -. new actions need approval again .-> C
```

## Stages

| Stage | You do | AI does | Done when |
|---|---|---|---|
| 1. Creative Studio | Set title, genre, language, aspect ratio, frame rate, artwork style and premise. Review the result. | **Generate Creative Plan**: story, narration, cast, environments, camera, scenes, durations, actions, speech | You apply the plan |
| 2. Storyboard | Check each scene's plan (no preview) | **Regenerate** or **Refine** one scene's actions only | You approve the storyboard |
| 3. References | Approve each character, environment, object and effect | **Design with AI** suggests a character look | All are approved |
| 4. Scene Production | Preview and edit actions, characters, environment and audio | **Generate with AI** builds a scene. **Use approved storyboard plan** does the same without AI | You approve each scene |
| 5. Audio & Composition | Upload voices and music, attach to speech cues, set volume and captions | Nothing | Audio and captions are right |
| 6. Preview & Export | Render a scene or the whole project, draft or approved | Nothing | You download the MP4 |

## Rules

- A new Creative Studio draft is not saved until you generate or save.
- Every AI result is a candidate. Nothing changes until you accept it.
- There is no creative-plan approval. Storyboard, reference and per-scene approvals are the only ones.
- Changing the premise, script, title, genre, language or artwork style clears the storyboard approval and all scene approvals.
- Changing the scene list, a scene title or a duration clears the storyboard approval.
- Changing aspect ratio, frame rate, resolution or caption mode clears scene approvals.
- No silent provider fallback and no automatic approval.

## Next work, in order

1. **Fix failing generation.** The creative-plan prompt omits motion rules the validator enforces (sit before stand, stand before moving, no overlapping body actions, a walk must have a new destination). Add them, and make the error name the scene, character and time.
2. **Prove the AI path.** Run one real generation through stages 1 to 3. This has not been verified yet and uses provider allowance.
3. **Stop false "Unsaved edits".** Clicking a stage in the stepper marks the project as changed.
4. **Repair the browser check.** `tests/browser-check.mjs` fails at its delayed-save step.
5. **Update the README.** Its Creative Studio lines still mention an approval step.

## Later

Automatic voice generation, lip-sync and media-based Story DNA are not built.
