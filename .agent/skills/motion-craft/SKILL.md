---
name: motion-craft
description: Remotion motion-design, shotcraft, and visual engineering rules (inspired by remotion-dev/skills, iart-ai/motion-skills, video-shotcraft, and jakubkrehel/better-motion) for creating crisp, non-AI-slop code-animated YouTube scenes.
---

# Motion Craft & Shotcraft Rules

Use these rules whenever authoring or generating Remotion animation scenes in this repository:

## 1. Visual Storytelling First (Zero Generic Slop)
- Every scene MUST visually depict the **specific physical object, mechanism, force, structure, or event** being spoken in that beat.
- Never fall back to generic boxes, empty radar circles, or bullet lists unless the narration is literally about radar or a list.
- Vary shot recipes across consecutive scenes:
  1. `cutaway-diagram` — cross-section showing internal stress, fluid flow, wiring, or hidden failure points.
  2. `force-vector-simulation` — physical object reacting to animated `ForceArrow` loads (wind, gravity, pressure, torque, buoyancy).
  3. `split-before-after` — left vs. right comparison (expected design vs. actual failure).
  4. `zoom-reveal` — `CameraMove` pushing into a microscopic crack, joint, valve, or bolt with `CalloutPin` labels.
  5. `map-trajectory` — clean vector route/orbit/path drawing itself with moving marker and distance/time readouts.
  6. `wave-oscillation` — live sinusoidal resonance, vibration, frequency, or signal wave deforming a structure.
  7. `system-architecture` — multi-node technical flow with glowing dashed current pulses (`strokeDashoffset`).
  8. `chronological-cascade` — Domino/chain-reaction sequence where Event A triggers Event B triggers Event C.

## 2. Motion & Easing Discipline (`better-motion`)
- Never use raw linear motion for UI entrances — use `spring({ frame, fps, config: { damping: 16, stiffness: 130 } })` or `easeOutCubic` / `easeInOutCubic` from `./primitives`.
- Wrap every scene in `<CameraMove frame={frame} durationInFrames={durationInFrames} ...>` so there is always subtle, filmic camera life (1.0 → 1.05 push-in, gentle pan, or `shakeAt` on impact beats).
- Stagger secondary elements by 6–12 frames so the viewer's eye reads: **focal structure → action/force → callout pin/metric**.

## 3. Optical Hierarchy & Safe Zones
- Canvas is `1920x1080` on dark `#07090e` grid.
- Top `0..75px` is reserved for the progress/header bar.
- Bottom `910..1080px` is reserved for word-synced captions.
- Keep all primary artwork and callouts cleanly inside `x: 100..1820, y: 110..890`.
- Use 3 layers of depth: dim background guide lines (`opacity: 0.15`), crisp mid-ground schematic (`#e4e4e7` / `#334155`), and glowing foreground action (`#38bdf8` cyan, `#f59e0b` amber, `#ef4444` danger, `#10b981` recovery).
- Use `lucide-react` icons for recognizable objects (ships, satellites, bridges, alerts, gauges, waves, wind, zap, shield, cpu) paired with custom animated SVG geometry — never clunky stick-figure SVGs.
