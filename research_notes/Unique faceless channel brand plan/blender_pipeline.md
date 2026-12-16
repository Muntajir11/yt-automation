# Free Blender-based pipeline for stylised 3D/2.5D explainers, driven by an AI coding agent (state as of Dec 2026)

Scope: one person plus Claude Code. Hardware is an Asus TUF with an RTX 3060 Laptop GPU (6 GB) and an Apple M5 Mac. The pipeline already has HyperFrames, Remotion, VoiceStudio and ffmpeg. Free software and free assets only.

Version context (flag for every recommendation below):
- **Blender 5.3** is the current release. It came out on 10 Nov 2026 and is not an LTS release. Its additions are native Gaussian splats, Vulkan as the default backend on Windows and Linux, a Projects system, asset libraries shipped as extensions, a DLSS 4.5 Ray Reconstruction denoiser that needs NVIDIA driver 620 or newer, and VSE ripple editing — [Phoronix](https://phoronix.com/news/Blender-5.3-Released); [digitalproduction](https://digitalproduction.com/2026/11/11/blender-5-3-splat-happens-and-everything-else-gets-better/); [GamingOnLinux](https://www.gamingonlinux.com/2026/11/the-incredible-open-source-3d-creation-suite-blender-5-3-is-out-with-vulkan-by-default/); [alternativeto](https://alternativeto.net/news/2026/11/blender-5-3-adds-3d-gaussian-splats-vulkan-by-default-on-windows-linux-and-a-dlss-denoiser/)
- **Blender 5.2 LTS** came out on 14 Jul 2026 and is supported until Jul 2028. It adds experimental node-based hair and cloth physics in Geometry Nodes (an XPBD solver), Empty objects, bundles and lists in Geometry Nodes, a Cycles texture cache, a Principled BSDF Thin Wall mode, EEVEE usability fixes, and string nodes in the compositor — [blender.org 5.2](https://www.blender.org/releases/5-2/); [alternativeto](https://alternativeto.net/news/2026/7/blender-5-2-lts-brings-node-based-physics-online-asset-libraries-and-new-fill-algorithm/); [digitalproduction](https://digitalproduction.com/2026/07/21/blender-5-2-lts-lands-with-node-physics/)
- **Blender 5.0** came out in Nov 2025. Its notes cover HDR display support, ACES workflows and a VSE overhaul — [itsfoss](https://itsfoss.com/news/blender-5-0-release/). It also changed EEVEE's Python engine identifier from `BLENDER_EEVEE_NEXT` to `BLENDER_EEVEE`, which breaks scripts written for 4.2–4.5 — [Blender 5.0 EEVEE notes](https://developer.blender.org/docs/release_notes/5.0/eevee/)
- Recommendation (inference): pin **5.2 LTS** for production scripts and add-ons. Use 5.3 only if you need splats or the DLSS denoiser. One guide warns that every Blender release breaks some add-ons — [CGChannel 5.3](https://www.cgchannel.com/?p=180007) via search summary.

---

## 1. Render engines and render times on the user's hardware (EEVEE vs Cycles, RTX 3060 Laptop OptiX, Apple Silicon Metal)

### Takeaway
For stylised explainers, use EEVEE. Once it is tuned it is usually seconds per frame, while Cycles takes minutes. A 2.5-minute video at 30 fps is about 4,500 frames, so the per-frame cost decides whether the project is feasible. I found no published per-frame numbers for a 1080p stylised scene on an RTX 3060 Laptop or on an M5. The user has to benchmark one representative frame on each machine.

### Cited Findings
- Forum anecdote: one scene took 20 min per frame in Cycles and 18 s per frame in EEVEE, after about 10 minutes of tuning materials and settings for EEVEE — [Blender Artists, via search summary](https://blenderartists.org/t/cycles-vs-eevee-next-comparison/1540799)
- Another forum comparison: Cycles took about 1:14–1:26 per shot and EEVEE about 0:06 — [Blender Artists render-time threads, via search summary](https://blenderartists.org/tag/render-time/217.md)
- Counterpoint from Blender Studio on a heavy production scene: EEVEE needed about 3 min per frame on their hardware, and "with medium to large scenes Cycles isn't much slower to render" — [Blender Studio, Snow Parkour with EEVEE](https://studio.blender.org/blog/rendering-snow-parkour-animation-with-eevee)
- A 2026 render-farm guide recommends EEVEE for motion graphics, stylised and toon looks, and long animations — [Super Renders Farm](https://www.superrendersfarm.com/article/eevee-vs-cycles-cloud-render-farm-comparison-2026) (vendor source)
- Indicative GPU comparison: Blender 3.3 Classroom scene, RTX 3060 (variant unclear) about 31 s with OptiX, M3 10-core GPU about 128 s with Metal — [Notebookcheck](https://www.notebookcheck.net/M3-10-Core-GPU-vs-NVIDIA-GeForce-RTX-3060-vs-M3-Pro-14-Core-GPU_11633_10960_12032.247598.0.html). Different scene, older Blender, and not an M5.
- Blender Open Data: the only RTX 3060 Laptop entry found is a legacy 2.90 benchmark that cannot be compared with the current dataset. Secondary reports put the M4 Max 40-core at about 5,208 on Open Data, just under an RTX 4080 Laptop — [opendata entry](https://opendata.blender.org/benchmarks/cbc6dc5b-14e8-4922-bcbc-bc41e28b7d48); [Notebookcheck M4 Max](https://www.notebookcheck.net/Apple-M4-Max-defeats-RTX-4070-Desktop-GPU-in-Blender-benchmark-trades-blows-with-RTX-4080-Laptop.920575.0.html)
- Benchmark caveat: Metal, CUDA, OptiX, HIP and CPU can rank devices very differently — [sbc-bench notes](https://github.com/ThomasKaiser/sbc-bench/blob/master/Benchmarking_some_benchmarks.md)
- Blender 5.0 EEVEE: faster light-probe volume baking, faster shader compilation on NVIDIA, and view-layer overrides — [Blender 5.0 EEVEE notes](https://developer.blender.org/docs/release_notes/5.0/eevee/); [CGChannel 5.0](https://www.cgchannel.com/?p=171940)
- Blender 5.3 adds DLSS 4.5 Ray Reconstruction as a denoiser (NVIDIA driver 620 or newer) — [Phoronix](https://phoronix.com/news/Blender-5.3-Released); [digitalproduction](https://digitalproduction.com/2026/11/11/blender-5-3-splat-happens-and-everything-else-gets-better/)
- Headless EEVEE preview render on Blender 5.2.2: "about one second" for a simple low-poly prop scene — [sumguy.com](https://sumguy.com/blender-mcp-vs-headless-bpy/)

### Inferences
- Frame budget: 4,500 frames at 5 s each is about 6.25 h; at 20 s each it is about 25 h. Aim for 2–10 s per frame in EEVEE at 1080p on the 3060 Laptop. Use Cycles only for short hero shots or stills such as thumbnails.
- Ways to keep per-frame cost low:
  - Render at 30 fps rather than 60.
  - Use flat or toon materials, which need few samples.
  - Cut EEVEE samples and turn off raytracing where the look allows.
  - Bake light probes once.
  - Render only the 3D layer with a transparent background and let HyperFrames/Remotion draw the 2D type and graphics.
  - Reuse the same render for the Short by reframing it.
  - Hold a single still frame and push in during the edit instead of re-rendering it.
- 6 GB of VRAM on the 3060 Laptop limits scene size, texture resolution and splats. Keep textures at 1–2K. The Mac's unified memory has more headroom, but its Metal speed relative to OptiX is unknown for M5.
- The DLSS denoiser in 5.3 should apply to the RTX 3060 (Ampere), but I have not confirmed this against NVIDIA's Ray Reconstruction support list.
- Split work across both machines with frame ranges (`-s`/`-e`). For example, the Windows laptop renders shots 1–5 while the Mac renders shots 6–10. That is a two-machine "farm" at no cost.

### Gaps
- No published s/frame for a 1080p stylised EEVEE scene on an RTX 3060 Laptop or Apple M5 (M5 Blender Open Data numbers not found). Benchmark one representative shot on each machine.
- Could not fetch docs.blender.org or the blender.org release pages (HTTP 403). EEVEE sample and raytracing setting names for 5.2/5.3 are not verified here.
- Whether Vulkan as the default backend in 5.3 changes EEVEE speed on the 3060 Laptop is unverified.

---

## 2. Achievable stylised looks (Grease Pencil, toon/NPR, Line Art, diorama, paper, clay, low-poly) and procedural science visuals

### Takeaway
All the target looks are possible in free Blender with EEVEE. The useful levers are Grease Pencil v3 (2D-in-3D, motion blur since 5.0), shader-to-RGB toon ramps and Line Art outlines, and Geometry Nodes, which gained node physics in 5.2. Official NPR work in EEVEE is still in progress, so plan toon looks around current tools rather than promised features. Molecular Nodes covers molecules from PDB data.

### Cited Findings
- Grease Pencil in 5.0:
  - Render motion blur, enabled in render settings with adjustable steps. Known limitation: compositing behind meshes ignores motion blur and can leave hard edges.
  - A new Join Strokes mode.
  - A Curve Data panel in edit mode.
  - Sources: [Blender 5.0 Grease Pencil notes](https://developer.blender.org/docs/release_notes/5.0/grease_pencil/); [CGChannel 5.0](https://www.cgchannel.com/?p=171940) (per-point corner types, Pen tool)
- Grease Pencil in 5.1: the 5.0 fill workaround for Geometry Nodes text-to-fill setups is no longer needed, but the changed fill workflow may break other setups — [Blender 5.1 Grease Pencil notes](https://developer.blender.org/docs/release_notes/5.1/grease_pencil/). 5.2 adds a new fill algorithm — [alternativeto 5.2](https://alternativeto.net/news/2026/7/blender-5-2-lts-brings-node-based-physics-online-asset-libraries-and-new-fill-algorithm/)
- Grease Pencil v3 arrived in Blender 4.3 and removed the old screen-space stroke-thickness option. This affects older tutorials — [Blender developer/forum summary via search](https://projects.blender.org/blender/blender/issues/118216)
- EEVEE NPR: the design task and prototype are still active. Developers are still discussing how Grease Pencil should fit into the NPR engine — [NPR Design #120403](https://projects.blender.org/blender/blender/issues/120403); [NPR Prototype To-Dos #127354](https://projects.blender.org/blender/blender/issues/127354); [devtalk feedback](https://devtalk.blender.org/t/eevee-npr-prototype-feedback/37098?page=15). An 80.lv report says new EEVEE nodes for custom material lighting were set to debut in 5.3. That is not an official note, and I could not verify it against the 5.3 release notes.
- Blender Studio avoided Line Art for outlines on a production because Grease Pencil data was not then compatible with Geometry Nodes. Older source, possibly outdated — [Blender Studio, Wing It shading](https://studio.blender.org/blog/shading-and-rendering-of-wing-it)
- Geometry Nodes in 5.2 LTS:
  - Experimental node-based hair and cloth physics (XPBD).
  - Support for Empty objects, bundles and lists.
  - Source: [alternativeto 5.2](https://alternativeto.net/news/2026/7/blender-5-2-lts-brings-node-based-physics-online-asset-libraries-and-new-fill-algorithm/)
- Gaussian splats in 5.3: splats are scene data with import, Geometry Nodes access and rendering in Workbench, EEVEE and Cycles. There is no export yet — [digitalproduction](https://digitalproduction.com/2026/11/11/blender-5-3-splat-happens-and-everything-else-gets-better/)
- Molecular Nodes (Brady Johnston):
  - GPL-3.0-or-later.
  - Fetches structures from the PDB by 4-character code and from the AlphaFold DB, and imports .pdb and .mmCIF files.
  - Installs from Blender's Get Extensions menu; the listing now says Blender 5.1+.
  - Sources: [extensions.blender.org](https://extensions.blender.org/add-ons/molecularnodes/); [docs](https://bradyajohnston.github.io/MolecularNodes/)
- Paid toon add-ons exist (Make It Toon, Paranormal Toon Shader, NPR Shader Kit). They are out of scope because the brief is free only — [Superhive](https://superhivemarket.com/products/make-it-toon)

### Inferences (look recipes; technique knowledge, not sourced above)
- **Diorama / miniature tilt-shift:**
  - Small-scale scene with strong depth of field (low f-stop, close focus).
  - Slightly raised camera angle and saturated materials.
  - Animate on 2s for a stop-motion feel.
  - All native camera DoF; no add-on needed.
- **Paper-craft:**
  - Solidify-modified planes with a CC0 paper texture from ambientCG or Poly Haven.
  - Soft contact shadows.
  - Stepped animation (constant interpolation or on 2s).
- **Clay:**
  - Rough Principled material with subtle noise bump and a slight subsurface.
  - Displace with low-frequency noise for thumbprints.
  - Animate on 2s; small random per-frame jitter on the noise seed gives "boil".
- **Low-poly:** flat shading with a decimate or low-segment mesh, plus Kenney or Quaternius assets, which already have this look.
- **Toon / NPR:**
  - Shader to RGB → Color Ramp (constant).
  - Line Art modifier or an inverted-hull Solidify outline.
  - Consistent palette limited to the channel's brand colours.
- **Procedural science visuals in Geometry Nodes:**
  - Instancing on points for particles and molecules.
  - Simulation zones for growth and diffusion (zones since 4.x).
  - Curve primitives plus time for orbits.
  - 5.2 node physics for hair or cloth demos.
  - Molecular Nodes for real protein data. This gives a factual, non-generic look that AI video cannot fake.
- What makes the channel distinctive: pick one look (for example, toon plus paper diorama) and lock it into a template `.blend` that every episode copies. Consistency reads as premium; mixing looks reads as slop.

### Gaps
- Could not verify whether 5.3 shipped the new EEVEE NPR material-lighting nodes (blender.org release pages returned 403).
- Line Art performance on long animations and its compatibility with Geometry Nodes in 5.x are not verified.
- Free add-ons such as Camera Shakify, Grease Pencil tools and BlenderGIS: I did not check their licence or 5.x compatibility (not reached within the tool budget). Only Molecular Nodes is verified.

---

## 3. Agent control: Blender MCP servers vs headless `blender -b -P script.py`

### Takeaway
Use **headless bpy scripts as the source of truth** for anything rendered: reproducible, versionable, parallel and CI-checkable. Use a live **Blender MCP** session only for exploring and looking at a scene. ahujasid's project has been renamed `mcp-for-blender`, moved to GPL-3 from v2.4.0, and runs arbitrary Python with no authentication. Its cloud generation tools (Hyper3D, Hunyuan3D, Meshy, World Labs, MiniMax video) are not free/local, so leave them off for this pipeline.

### Cited Findings
- `ahujasid/blender-mcp` is now **mcp-for-blender**:
  - Install: `uvx mcp-for-blender`, with an add-on installed by `uvx mcp-for-blender install-addon`. Listed clients include Claude Code.
  - Tools: `execute_blender_code`, `look` (viewport, camera, multi-angle, wireframe, renders), `get_scene_info`, `search_assets`/`import_asset` (Poly Haven, Sketchfab, Poly Pizza), and cloud tools `generate_3d` (Tripo, Hunyuan3D, Hyper3D Rodin, Meshy), `generate_gaussian_world` (World Labs, needs Blender 5.3+), `generate_image` and `generate_video`.
  - Supports Blender 3.0+.
  - Source: [mcp-for-blender README](https://raw.githubusercontent.com/ahujasid/mcp-for-blender/HEAD/README.md); [PyPI](https://pypi.org/project/blender-mcp)
- Caveats in the same README:
  - "ALWAYS save your work before using it."
  - "Remote access has no authentication or encryption and lets clients run Python in Blender."
  - Run only one MCP server instance.
  - Timeouts mean you should break requests into smaller steps.
  - Asset downloads run on Blender's main thread, which freezes the UI.
  - `BLENDER_MCP_SAFE_MODE=1` is off by default.
  - Anonymous usage telemetry is on by default; `DISABLE_TELEMETRY=true` turns it off.
  - Licence is GPL-3 from 2.4.0 (MIT up to 2.3.4).
  - Source: [README](https://raw.githubusercontent.com/ahujasid/mcp-for-blender/HEAD/README.md)
- A developer described the original open-source blender-mcp as having no light control, no modifiers, no animation, Principled-only shaders and read-only Geometry Nodes, beyond what raw `execute_blender_code` can do — [dev.to](https://dev.to/glglgl/from-blender-mcp-to-3d-agent-the-evolution-of-ai-powered-blender-modeling-1m7d) (via search summary)
- Another MCP server (sandraschi/blender-mcp) blocks `bpy.ops.render.render()` because it freezes Blender's main thread, and renders in an async subprocess instead — [GitHub sandraschi/blender-mcp](https://github.com/sandraschi/blender-mcp) (via search summary)
- Headless pattern on Blender 5.2.2, from sumguy.com:
  - `blender -b --python-exit-code 1 --python build.py -- --norender`
  - Arguments after `--` reach the script through `sys.argv`.
  - `--python-exit-code 1` makes exceptions fail the process.
  - Build in under 1 s, build plus EEVEE preview about 1.2 s; an MCP screenshot call takes 1.2–2.4 s.
  - Its rule: use live MCP for a first model or viewport tweaking. Use headless for batches of 5+, multiple agents, reproducible output and enforcing budgets. Once a model looks right, "the script is the source of truth."
  - Source: [sumguy.com](https://sumguy.com/blender-mcp-vs-headless-bpy/)
- Common bpy failure modes when Claude writes scripts:
  - `bpy.ops` "context is incorrect" errors, because operators need an active object or mode.
  - Orphan data building up in batch loops.
  - API drift between versions.
  - Prefer data-API calls over operators.
  - Source: [claudecodeguides.com](https://claudecodeguides.com/claude-code-blender-python-scripting-2026/) (examples unverified by that guide itself)
- EEVEE's engine id is `BLENDER_EEVEE` in 5.x (renamed from `BLENDER_EEVEE_NEXT`) — [Blender 5.0 EEVEE notes](https://developer.blender.org/docs/release_notes/5.0/eevee/)

### Inferences (recommended agent loop)
1. **Template `.blend`** per look: camera rig, lights, colour management, materials and a brand palette node group. The agent never builds a look from scratch.
2. **One Python file per shot** (`shots/s03_orbit.py`). It loads the template, builds or animates with the data API (not `bpy.ops`), and sets the frame range from narration timings. The kit already times every word, so the script can read `audio/` timing JSON and key animation to the word.
3. **Preview pass:**
   - `blender -b template.blend --python-exit-code 1 -P shots/s03.py -- --preview`
   - Workbench or low-sample EEVEE at 50%, every 5th frame.
   - The agent reads the PNGs (Claude can view images) and fixes framing.
4. **Final pass:** the same script with `-- --final`, writing a PNG/EXR sequence to `film/main/s03/####`.
5. **MCP only for look development:** use `look` to inspect the template interactively, then write the result back into the script.
6. Pin the Blender version in CLAUDE.md and the scripts (assert `bpy.app.version >= (5,2,0)`) to stop API drift.
7. Security: MCP runs arbitrary code with no auth, so bind it to localhost only, turn telemetry off and keep cloud tools disabled. These are not free/local, and they create AI-generated assets the brief excludes.

### Gaps
- No independent reliability benchmark (success rate per prompt) for Blender MCP vs headless was found; the evidence is anecdotal blog posts.
- Exact CLI flags `-a`, `-f`, `-s/-e`, `-o ####`, `-E`, `--cycles-device OPTIX|METAL` could not be checked against docs.blender.org (403). They are long-standing flags, but verify with `blender --help` on the installed version.

---

## 4. Free assets, fonts, SFX and music with licences safe for monetised YouTube

### Takeaway
Safest (CC0, no attribution): Poly Haven, ambientCG, Kenney, Quaternius, Sketchfab models filtered to CC0, Freesound CC0, and NASA 3D Resources (with NASA brand caveats). Usable with credit: Sketchfab CC-BY and Freesound CC-BY. BlenderKit free assets are royalty-free for commercial use. **Avoid NC licences** (Sketchfab CC-BY-NC, Freesound CC-BY-NC and Sampling+). Pixabay music is licensed for monetisation, but some tracks are still registered in Content ID.

### Cited Findings
- **Poly Haven:** CC0, commercial use with no credit, no account needed. Its site terms (separate from the file licence) reportedly forbid scraping or data mining without permission, which matters for agent bulk-download — [lilachbullock](https://www.lilachbullock.com/where-to-get-free-hdris/); [3dtexel](https://3dtexel.com/free-cc0-texture-libraries-compared/) (secondary sources)
- **ambientCG:** CC0 1.0. Sources disagree on whether it also offers 3D models — [artivoxa](https://www.artivoxa.com/ambientcg-vs-polyhaven-vs-poliigon-free-texture-sites-compared/); [cinevva](https://app.cinevva.com/guides/free-textures-hdris-materials) (secondary)
- **Kenney:** game assets on its asset pages are public domain (CC0) and allowed in commercial projects. The Kenney logo and brand are not covered — [kenney.nl/support](https://kenney.nl/support); [cinevva](https://app.cinevva.com/guides/game-asset-licenses)
- **Quaternius:** described as CC0; you may not resell the raw assets. No primary licence page was checked — [licenseorg](https://licenseorg.com/guide/3d-assets/quaternius) (secondary; verify on quaternius.com)
- **Sketchfab:**
  - All free downloadable models carry CC licences. CC BY is the default; NC, ND and SA are optional restrictions. CC BY-NC forbids commercial use.
  - About 2,000+ models are CC0.
  - CC BY requires crediting the author and the source.
  - Sketchfab has restricted generative-AI use of free models.
  - Sources: [Sketchfab CC intro](https://sketchfab.com/blogs/community/an-introduction-to-creative-commons-licenses); [Download API guidelines](https://sketchfab.com/developers/download-api/guidelines); [Crediting users](https://help.sketchfab.com/en/articles/16152215-crediting-users-for-3d-model-downloads); [AI restriction post](https://sketchfab.com/blogs/community/restricting-generative-ai-use-of-free-models)
- **BlenderKit:** "everything you download is available for commercial use." The Royalty Free licence allows commercial use without crediting the author but forbids reselling the asset as-is. Check the licence on each asset — [BlenderKit licences](https://www.blenderkit.com/docs/licenses/); [Licensing FAQ](https://www.blenderkit.com/docs/licenses/licensing-faq/). CGChannel reports about 48,000 free models, HDRIs and materials — [CGChannel](https://www.cgchannel.com/?p=170308)
- **NASA 3D Resources:** "These assets are free and without copyright," with a pointer to NASA's media usage guidelines (logo, insignia and endorsement rules live there) — [GitHub nasa/NASA-3D-Resources](https://github.com/nasa/NASA-3D-Resources); [NASA images and media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media)
- **Freesound:**
  - Licences are CC0, CC-BY and CC-BY-NC, plus the legacy Sampling+.
  - CC-BY-NC means "you can't earn any money with the piece of work you create."
  - CC-BY credit should give the title, the uploader, a Freesound link and the licence. A linked credits page is fine for long lists.
  - The site keeps an attribution page listing your downloads.
  - Source: [Freesound FAQ](https://freesound.org/help/faq/)
- **Pixabay music:**
  - The licence covers monetised YouTube with no credit.
  - Some tracks are registered in Content ID by their authors or distributors, marked with a shield icon.
  - The Pixabay licence certificate is the dispute tool. A rejected appeal can escalate toward a copyright strike.
  - Sources: [mubert blog](https://mubert.com/blog/pixabay-music-licence-content-id-claims); [Play House](https://playhousesound.com/how-to-clear-a-youtube-content-id-claim-with-a-pixabay-license-certificate/) (secondary)
- **YouTube Audio Library:** YouTube says its music and SFX are safe and won't be claimed through Content ID. Credit is needed only for tracks marked Creative Commons — [foximusic](https://www.foximusic.com/blog/need-background-music-that-wont-trigger-content-id/) (secondary)

### Inferences
- Keep a `CREDITS.md` or `licences.json` per episode with source URL, licence and author for every third-party asset. The kit's `finish` step can append CC-BY credits to `description.txt` automatically. Reject any asset whose licence field is NC, ND or unknown.
- First choice for music: YouTube Audio Library tracks that need no attribution (no Content ID risk). Pixabay only for tracks without the shield, and keep the certificate PDF in the episode folder.
- Prefer kit-style CC0 asset packs (Kenney, Quaternius, Poly Haven) and restyle them with the channel's toon or paper materials. Unmodified popular assets are recognisable, and restyling makes them read as original.
- Poly Haven forbids scraping, so have the agent download only the specific assets it needs, through the official API or add-on, not in bulk.

### Gaps
- **Smithsonian Open Access 3D:** the official FAQ returned 403. Not verified here; only items marked CC0 should be assumed safe.
- **Free fonts** (for example Google Fonts under the SIL OFL): not researched within the tool budget.
- Exact YouTube Audio Library attribution wording: no primary source found.
- Poly Haven and ambientCG licences are cited through secondary sites. The official licence pages were not fetched.

---

## 5. Combining Blender renders with HyperFrames/Remotion (passes, alpha sequences, colour management)

### Takeaway
Render the 3D layer from Blender as a **transparent RGBA PNG sequence, with Film > Transparent on**. Use the **Standard** view transform when the shot has to match flat brand colours and HTML/GSAP graphics exactly. Use **AgX** for "cinematic" lit shots, accepting that it shifts saturated colours. Composite the type, captions and 2D graphics in HyperFrames or Remotion on top. EXR is better for grading but needs conversion before the browser-based compositors can use it.

### Cited Findings
- **Standard vs AgX:**
  - Standard is essentially a linear sRGB transform that keeps 1.0 at 1.0, with no highlight roll-off.
  - AgX rolls off highlights and compresses shadows, but at the cost of accurate sRGB colour reproduction.
  - Sources: [Blender PR #106355](https://projects.blender.org/blender/blender/pulls/106355); [Blender 4.0 colour management notes](https://wiki.blender.org/release_notes/4.0/color_management/)
- The order of view transforms matters when you composite inside Blender. Users fix transparent-edge and colour problems by saving with Standard, or by applying the view transform manually with a Convert Colorspace node before Alpha Over — [Blender Artists](https://blenderartists.org/t/2d-image-sequence-in-3d-world-file-output-and-image-input-compositing-problem/1517462)
- PNG is 8-bit and loses data compared with EXR, which is an intermediate format — [Blender Artists](https://blenderartists.org/t/compositing-color-profiles/1591438)
- Users report white edges when importing transparent EXR view layers into other compositors, an alpha premultiplication issue — [Blender Artists](https://blenderartists.org/t/exr-transparent-view-layers-white-edges-in-davinci/1522844)
- Blender 5.0 added HDR display support and ACES workflows. 5.2 added input colour spaces for Apple, ARRI, Blackmagic, Canon and Sony cameras — [itsfoss 5.0](https://itsfoss.com/news/blender-5-0-release/); [alternativeto 5.2](https://alternativeto.net/news/2026/7/blender-5-2-lts-brings-node-based-physics-online-asset-libraries-and-new-fill-algorithm/)
- Grease Pencil motion blur is ignored when compositing behind meshes, which can leave hard edges — [Blender 5.0 GP notes](https://developer.blender.org/docs/release_notes/5.0/grease_pencil/)

### Inferences (recommended hand-off)
- **Default:**
  - Blender writes `film/main/sNN/####.png` as RGBA 8-bit, Standard view transform, sRGB, transparent background.
  - ffmpeg packs each shot into a ProRes 4444 or VP9/WebM-with-alpha clip, or HyperFrames/Remotion read the PNG sequence directly.
  - HyperFrames does cuts, transitions, captions and titles over a background colour taken from the same brand hex.
- **Why Standard:** brand hex values in CSS and the colours in Blender then match exactly. With AgX, a brand red rendered in Blender will not match the same red drawn in HTML.
- **For lit, cinematic shots:** render AgX to an opaque PNG or MP4 and treat the shot as a full-frame plate rather than an overlay.
- **Passes worth rendering as separate PNGs:** a shadow or AO pass (multiply in the compositor for grounding), Line Art or Grease Pencil on its own view layer (animate its opacity in GSAP), and Cryptomatte only if per-object masking is needed in the edit.
- Avoid 8-bit banding in gradients by adding a little noise or grain in the edit. If heavy grading is needed, render 16-bit PNG.
- Remotion and HyperFrames are browser-based, so EXR is not a direct input. Tone-map EXR to PNG in Blender or ffmpeg first.

### Gaps
- No primary documentation found on how HyperFrames/Remotion handle premultiplied vs straight alpha PNG sequences. Blender PNG output is straight (unassociated) alpha by convention, but I did not verify this against the 5.x docs. Run a 10-frame test with a semi-transparent edge before committing.
- ACES 2.0 / 5.0 colour-management specifics (default working space changes) were not verifiable because the blender.org pages returned 403.

---

## 6. Audio: sound design, music, mixing to -14 LUFS

### Takeaway
Sound design comes from Freesound CC0/CC-BY and the YouTube Audio Library SFX. Music comes from the YouTube Audio Library first, then Pixabay without the Content ID shield. Mix narration, music bed (ducked) and SFX in ffmpeg, then master with **two-pass `loudnorm`, linear mode, I=-14, TP about -1.5 dBTP**. -14 LUFS is a widely used community target; YouTube has not published it as a spec.

### Cited Findings
- **Two-pass loudnorm:**
  - Pass 1 measures with `print_format=json`.
  - Pass 2 feeds the measured I, TP, LRA and threshold back in with `linear=true`, a constant gain that preserves dynamics. Two-pass without `linear=true` defeats the purpose.
  - Source: [dev.to two-pass guide](https://dev.to/masonwritescode/two-pass-loudness-normalization-with-ffmpeg-loudnorm-the-right-way-1nm3); [dev.to loudnorm guide](https://dev.to/javidjamae/ffmpeg-loudnorm-filter-ebu-r128-loudness-normalization-guide-15d4)
- **Target disagreement:**
  - Many guides say YouTube normalises to -14 LUFS; others use -16.
  - True peak values of -1 to -2 dBTP are commonly advised.
  - Videvo notes YouTube does not publicly state its loudness standard.
  - Sources: [Videvo](https://videvo.net/blog/?p=40770); [Korben](https://korben.info/en/ffmpeg-normalize-audio-volume-loudnorm.html)
- `ffmpeg-normalize` (Python) wraps two-pass loudnorm — [PyPI](https://pypi.python.org/pypi/ffmpeg-normalize)
- Freesound licence rules and Pixabay/YouTube Audio Library Content ID caveats: see section 4 — [Freesound FAQ](https://freesound.org/help/faq/); [mubert](https://mubert.com/blog/pixabay-music-licence-content-id-claims)

### Inferences
- The project's kit already masters narration to -14 LUFS (`kit voice N --recorded`, per CLAUDE.md). Mastering the full mix again after adding music and SFX is what matters, so run the two-pass loudnorm on the final mix in `kit finish`.
- **Ducking:** `sidechaincompress` with narration as the key, or a simple volume envelope keyed to the word timings the kit already produces. Music sits about 18–24 dB under the voice.
- **Sound design cues:**
  - Whoosh on every camera move.
  - Soft tick or pop on each Grease Pencil element that appears.
  - Low "thump" on key reveals.
  - Generate the cue list from the shot scripts' keyframe times so SFX land frame-accurately.

### Gaps
- No official YouTube loudness specification found.
- Free local AI music or SFX generation was not researched. The brief allows only local, free tools, so licence and quality are unknown.

---

## 7. Local AI image tools (ComfyUI, SD/Flux on 6 GB VRAM) and "AI slop" risk

### Takeaway
On a 6 GB RTX 3060 Laptop, SDXL at 512–768 px and heavily quantised Flux GGUF (Q2/Q3) run in ComfyUI, but slowly and with a visible loss in quality. Use them only for **textures, concept boards and reference**, never as on-screen hero imagery. The Mac's unified memory may fit larger quants (not verified for M5). Visible AI imagery carries a perception risk for a channel whose selling point is premium, hand-built visuals.

### Cited Findings
- Guides suggest Flux Q2/Q3 GGUF for 6 GB. A community post argues the quality trade-off makes it not worth it on 6 GB — [localaimaster](https://localaimaster.com/blog/run-flux-on-low-vram-gpu); [r/StableDiffusion mirror](https://t.me/s/rStableDiffusion/62305)
- RTX 3060 Ti 8 GB, FLUX.1-dev Q4_K_S, `--lowvram`: about 90–150 s per 1024² image at 20 steps. FLUX.2 Klein 4B Q4_K_M: about 15–30 s at 4 steps — [eastondev low-VRAM guide](https://eastondev.com/blog/en/posts/ai/20260721-comfyui-low-vram-acceleration/) (self-reported)
- Older data: RTX 2060 6 GB, Flux Schnell NF4, about 30 s for a 512×768 image (FP8 took 107 s) — [Decrypt](https://decrypt.co/244307/flux-ai-generator-less-powerful-fp8-np4)
- SDXL on 6 GB: lower resolution (512–768) recommended, one image at a time. Hires fix, ControlNet and similar push memory well past 8 GB — [apatero](https://apatero.com/blog/complete-comfyui-low-vram-survival-guide-2025); [eastondev](https://eastondev.com/blog/en/posts/ai/20260721-comfyui-low-vram-acceleration/)
- Low-VRAM flags: `--lowvram --force-fp16 --fp8_e4m3fn-text-enc --preview-method none`. GGUF needs the city96 ComfyUI-GGUF node — [search summary of low-VRAM guides](https://apatero.com/blog/complete-comfyui-low-vram-survival-guide-2025)
- NVIDIA lists FLUX.2 models as optimised for RTX GPUs in ComfyUI — [NVIDIA blog](https://blogs.nvidia.com/blog/rtx-ai-garage-flux-2-comfyui)
- Sketchfab restricts generative-AI use of its free models — [Sketchfab](https://sketchfab.com/blogs/community/restricting-generative-ai-use-of-free-models)
- mcp-for-blender's `generate_3d`, `generate_image` and `generate_video` tools call cloud services (Tripo, Hunyuan3D, Rodin, Meshy, World Labs, MiniMax) — [README](https://raw.githubusercontent.com/ahujasid/mcp-for-blender/HEAD/README.md)

### Inferences
- **Safe AI uses** (invisible in the final frame or heavily transformed):
  - Tileable texture variations, then turned into a stylised toon or paper material.
  - Decal or poster art inside a diorama, shown small.
  - Mood boards before modelling.
  - Thumbnail background exploration, redrawn or rendered in Blender for the final.
- **Avoid:**
  - AI images as full-frame shots.
  - AI-generated 3D meshes (cloud tools, not free/local; recognisable mush topology).
  - AI video. The brief excludes it, and these are the strongest "slop" signals.
- Model licences vary: FLUX.1-dev is non-commercial, while FLUX.1-schnell and SDXL are more permissive. I did not verify current terms, so check each model's licence before using its output in a monetised video.

### Gaps
- No benchmark for a 6 GB RTX 3060 *Laptop* specifically, and none for Apple M5 with ComfyUI on MPS.
- Model licence terms (FLUX.1-dev non-commercial vs schnell Apache-2.0, FLUX.2 variants, SDXL OpenRAIL) were not verified from primary sources in this session.
- No data found on audience perception of AI-assisted textures vs fully AI visuals on YouTube explainers.
