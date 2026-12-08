import type { PipelineDef, ProviderDef, StageDef, Step } from "./types.js"
import { isGate, stepName } from "./types.js"

export class StageRegistry {
  private readonly map = new Map<string, StageDef>()

  register(stage: StageDef): void {
    if (this.map.has(stage.name)) throw new Error(`stage "${stage.name}" registered twice`)
    const dupOut = stage.produces.find((n, i) => stage.produces.indexOf(n) !== i)
    if (dupOut) throw new Error(`stage "${stage.name}" lists output "${dupOut}" twice`)
    this.map.set(stage.name, stage)
  }

  get(name: string): StageDef | undefined {
    return this.map.get(name)
  }

  list(): StageDef[] {
    return [...this.map.values()]
  }
}

export class ProviderRegistry {
  private readonly map = new Map<string, Map<string, unknown>>()
  private readonly defaults = new Map<string, string[]>()

  register(def: ProviderDef): void {
    const caps = this.map.get(def.capability) ?? new Map<string, unknown>()
    if (caps.has(def.name)) throw new Error(`provider "${def.capability}:${def.name}" registered twice`)
    caps.set(def.name, def.impl)
    this.map.set(def.capability, caps)
  }

  setDefaultOrder(capability: string, names: string[]): void {
    this.defaults.set(capability, names)
  }

  get<P>(capability: string, name: string): P {
    const impl = this.map.get(capability)?.get(name)
    if (impl === undefined) throw new Error(`unknown provider "${capability}:${name}"`)
    return impl as P
  }

  /**
   * Order to try providers in. `override` comes from workspace settings
   * (`providers.<capability>`); otherwise the module default; otherwise registration order.
   */
  order(capability: string, override?: unknown): string[] {
    const known = [...(this.map.get(capability)?.keys() ?? [])]
    let order: string[]
    if (override !== undefined && override !== null) {
      if (!Array.isArray(override) || !override.every((x) => typeof x === "string")) {
        throw new Error(`setting providers.${capability} must be a list of provider names`)
      }
      order = override
    } else {
      order = this.defaults.get(capability) ?? known
    }
    const unknown = order.filter((n) => !known.includes(n))
    if (unknown.length) {
      throw new Error(`unknown provider(s) for "${capability}": ${unknown.join(", ")} (known: ${known.join(", ") || "none"})`)
    }
    return order
  }

  list(): { capability: string; providers: string[]; defaultOrder: string[] }[] {
    return [...this.map.entries()].map(([capability, m]) => ({
      capability,
      providers: [...m.keys()],
      defaultOrder: this.defaults.get(capability) ?? [...m.keys()],
    }))
  }
}

export class PipelineRegistry {
  private readonly map = new Map<string, PipelineDef>()

  register(def: PipelineDef): void {
    if (this.map.has(def.name)) throw new Error(`pipeline "${def.name}" registered twice`)
    this.map.set(def.name, def)
  }

  get(name: string): PipelineDef | undefined {
    return this.map.get(name)
  }

  list(): PipelineDef[] {
    return [...this.map.values()]
  }
}

/**
 * Check a pipeline before any work starts, so a bad config fails loudly at creation
 * instead of halfway through an episode.
 */
export function validateSteps(steps: unknown, stages: StageRegistry): string[] {
  const errors: string[] = []
  if (!Array.isArray(steps) || steps.length === 0) return ["pipeline has no steps"]

  const seen = new Set<string>()
  const available = new Set<string>()
  steps.forEach((raw: unknown, i) => {
    const where = `step ${i + 1}`
    if (typeof raw !== "object" || raw === null) {
      errors.push(`${where}: must be an object`)
      return
    }
    const step = raw as Step
    const hasStage = "stage" in step && typeof step.stage === "string" && step.stage !== ""
    const hasGate = "gate" in step && typeof step.gate === "string" && step.gate !== ""
    if (hasStage === hasGate) {
      errors.push(`${where}: needs exactly one of "stage" or "gate"`)
      return
    }
    const name = stepName(step)
    if (seen.has(name)) errors.push(`${where}: "${name}" appears twice (step names must be unique)`)
    seen.add(name)
    if (isGate(step)) return

    if (step.maxAttempts !== undefined && !(Number.isInteger(step.maxAttempts) && step.maxAttempts >= 1)) {
      errors.push(`${where}: maxAttempts must be an integer >= 1`)
    }
    if (step.timeoutMs !== undefined && !(Number.isInteger(step.timeoutMs) && step.timeoutMs >= 1)) {
      errors.push(`${where}: timeoutMs must be an integer >= 1`)
    }
    const def = stages.get(step.stage)
    if (!def) {
      errors.push(`${where}: unknown stage "${step.stage}"`)
      return
    }
    for (const need of def.needs) {
      if (!available.has(need)) errors.push(`${where}: stage "${def.name}" needs "${need}", which no earlier step produces`)
    }
    for (const out of def.produces) available.add(out)
  })
  return errors
}
