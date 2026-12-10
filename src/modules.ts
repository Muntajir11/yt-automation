import type { FactoryModule } from "./kernel/types.js"
import { animateModule } from "./modules/animate/index.js"
import { cinemaModule } from "./modules/cinema/index.js"
import { demoModule } from "./modules/demo/index.js"
import { directorModule } from "./modules/director/index.js"
import { exportModule } from "./modules/export/index.js"
import { illustrateModule } from "./modules/illustrate/index.js"
import { llmModule } from "./modules/llm/index.js"
import { picturesModule } from "./modules/pictures/index.js"
import { publishModule } from "./modules/publish/index.js"
import { qcModule } from "./modules/qc/index.js"
import { researchModule } from "./modules/research/index.js"
import { scriptModule } from "./modules/script/index.js"
import { shortsModule } from "./modules/shorts/index.js"
import { storyboardModule } from "./modules/storyboard/index.js"
import { studioModule } from "./modules/studio/index.js"
import { thumbnailModule } from "./modules/thumbnail/index.js"
import { topicsModule } from "./modules/topics/index.js"
import { trendsModule } from "./modules/trends/index.js"
import { videoModule } from "./modules/video/index.js"
import { voiceModule } from "./modules/voice/index.js"

/**
 * Every module the factory loads. To add a stage or provider, create
 * src/modules/<name>/index.ts exporting a FactoryModule and list it here.
 *
 * Upload/analytics modules live in src/modules/youtube and src/modules/analytics
 * and stay unplugged until local video quality is verified.
 */
export const modules: FactoryModule[] = [
  demoModule,
  llmModule,
  cinemaModule,
  trendsModule,
  studioModule,
  topicsModule,
  researchModule,
  scriptModule,
  storyboardModule,
  animateModule,
  voiceModule,
  directorModule,
  illustrateModule,
  picturesModule,
  videoModule,
  shortsModule,
  thumbnailModule,
  qcModule,
  publishModule,
  exportModule,
]
