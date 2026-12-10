---
name: motion-craft
description: Broadcast 3D documentary motion-design, shotcraft, and visual engineering rules (LEMMiNO / Fern / Vox caliber) for Remotion + @remotion/three + OpenFreeMap + D3 + Iconify scenes.
---

# Broadcast 3D Documentary Shotcraft Rules

Use these rules whenever authoring or critiquing Remotion scenes in this repository:

## 1. Ready-Made 3D, Map, & Vector Libraries Only (Zero Amateur SVG Clip-Art)
- **NEVER** draw real-world objects (ships, bridges, aircraft, buildings, people, servers) out of raw 2D `<rect>` / `<circle>` / `<polygon>` SVG shapes.
- Always select the right broadcast engine for what the narrator is describing:
  1. **Physical Hardware / Structure / Vessel (`<Studio3DStage>` + `<StudioModel3D>` / `<Procedural3DAssembly>`):** Render illuminated 3D models shaded in unified documentary `clay`, `wireframe`, `metallic`, or `xray` shaders, with smooth 3D camera orbit/dolly and 1–2 crisp `<GlassCard>` HUD callouts positioned in a corner so the 3D subject breathes in the center.
  2. **Real-World Geography / City / Route (`<MapFlyover3D>`):** Fly a 56°-pitched 3D camera over OpenFreeMap extruded 3D buildings and Turf.js geodesic routes using real `[longitude, latitude]` coordinates, paired with a compact corner location/coordinate card.
  3. **Quantitative Anomaly / Timeline / Telemetry (`<D3TelemetryChart>` + `<DataCounter>`):** Plot real verified numbers with smooth Catmull-Rom D3 curves, critical threshold lines, and tabular `JetBrains Mono` counters.
  4. **Act Transitions (`<ActChapterCard>`):** Clean full-frame LEMMiNO-style chapter divider (`ACT I`, bold `Space Grotesk` headline, thin glowing horizontal rule).

## 2. Motion & Camera Discipline
- Never render a static frame: every 3D stage orbits/dollies smoothly across `[0, durationInFrames]`, every map flies smoothly, and every HUD card enters with `spring({ frame, fps, config: { damping: 18, stiffness: 130 } })`.
- Stagger HUD overlays by 8–16 frames so the viewer sees the **3D model or 3D map first**, followed by the supporting metric/label.

## 3. Widescreen 16:9 Composition & Safe Zones (No Burned-In Karaoke Captions)
- Canvas is `1920x1080` widescreen with **no** bottom karaoke caption bar — you have the full `y: 80..1010` height!
- Top `0..68px` is reserved for the subtle chapter/timecode header.
- Never stack more than **2** `<GlassCard>` overlays on a 3D or Map scene, and keep HUD cards anchored cleanly to corners/edges (`left: 80` or `right: 80`, max width `460px`) so the central 3D model or 3D building flyover is never covered by text boxes!
- Maintain high contrast (`#f4f6fb` text on `rgba(9,13,22,0.84)` glass cards) and concise labels (3–8 words max per card; never paste full narration paragraphs onto the screen).
