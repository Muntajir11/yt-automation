import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"; import { createStage } from "./assets/stage.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const load = (f) => { const b = fs.readFileSync(path.join(here, "assets/models", f)); return new Promise((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), "", res, rej)); };
const st = createStage({ cast: await load("cast.glb"), lane: await load("lane.glb") }, JSON.parse(fs.readFileSync(path.join(here, "assets/words-stage.json"), "utf8")), JSON.parse(fs.readFileSync(path.join(here, "assets/words.json"), "utf8")));
const real = (ts) => { let a = 0, b = st.tail.start; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (st.warpOpen(m) < ts) a = m; else b = m; } return +((a + b) / 2).toFixed(3); };   // stage time -> real time
const open = Object.fromEntries([0.5, 0.95, 1.1, 1.78, 3.95, 4.76].map((s) => [s, real(s)]));
fs.writeFileSync(path.join(here, "audio/cues.json"), JSON.stringify({ T: st.tail.T, open, tcrack: real(st.TCRACK), steps: st.steps.map((s) => ({ t: real(s.t), who: s.who })), end: st.END }, null, 1));
console.log(st.steps.length, "opening steps; end", st.END.toFixed(1), "; open cues", JSON.stringify(open));
