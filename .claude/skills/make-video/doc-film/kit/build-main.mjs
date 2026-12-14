// Writes main.js from main.tpl.js listing every acts/actNN.js in order (a broken act shows an error card over its
// own span instead of stopping the film). Run after adding or removing an act file: node build-main.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const acts = readdirSync(new URL('./acts/', import.meta.url)).filter((f) => /^act\d\d\.js$/.test(f)).sort().map((f) => './acts/' + f);
writeFileSync(new URL('./main.js', import.meta.url), readFileSync(new URL('./main.tpl.js', import.meta.url), 'utf8').replace('__ACTS__', JSON.stringify(acts)));
console.log('main.js with', acts.length, 'acts');
