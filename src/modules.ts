import type { FactoryModule } from "./kernel/types.js"
import { demoModule } from "./modules/demo/index.js"
import { llmModule } from "./modules/llm/index.js"
import { researchModule } from "./modules/research/index.js"
import { scriptModule } from "./modules/script/index.js"
import { topicsModule } from "./modules/topics/index.js"

/**
 * Every module the factory loads. To add a stage or provider, create
 * src/modules/<name>/index.ts exporting a FactoryModule and list it here.
 *
 * Build order: llm, topics, research, script, storyboard, voice, pictures,
 * video, shorts, thumbnail, qc, youtube, analytics.
 */
export const modules: FactoryModule[] = [demoModule, llmModule, topicsModule, researchModule, scriptModule]
