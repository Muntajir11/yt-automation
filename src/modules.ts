import type { FactoryModule } from "./kernel/types.js"
import { analyticsModule } from "./modules/analytics/index.js"
import { demoModule } from "./modules/demo/index.js"
import { llmModule } from "./modules/llm/index.js"
import { picturesModule } from "./modules/pictures/index.js"
import { qcModule } from "./modules/qc/index.js"
import { researchModule } from "./modules/research/index.js"
import { scriptModule } from "./modules/script/index.js"
import { shortsModule } from "./modules/shorts/index.js"
import { storyboardModule } from "./modules/storyboard/index.js"
import { thumbnailModule } from "./modules/thumbnail/index.js"
import { topicsModule } from "./modules/topics/index.js"
import { videoModule } from "./modules/video/index.js"
import { voiceModule } from "./modules/voice/index.js"
import { youtubeModule } from "./modules/youtube/index.js"

/**
 * Every module the factory loads. To add a stage or provider, create
 * src/modules/<name>/index.ts exporting a FactoryModule and list it here.
 *
 * Build order: llm, topics, research, script, storyboard, voice, pictures,
 * video, shorts, thumbnail, qc, youtube, analytics.
 */
export const modules: FactoryModule[] = [
  demoModule,
  llmModule,
  topicsModule,
  researchModule,
  scriptModule,
  storyboardModule,
  voiceModule,
  picturesModule,
  videoModule,
  shortsModule,
  thumbnailModule,
  qcModule,
  youtubeModule,
  analyticsModule,
]
