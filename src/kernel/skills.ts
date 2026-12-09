import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"

export interface LoadedSkill {
  id: string
  path: string
  content: string
}

/**
 * Curated skill files loaded at runtime by pipeline stages (both locally and in Docker on Oracle).
 * Keeps prompts grounded in Remotion best practices + motion-craft shotcraft rules.
 */
const PIPELINE_SKILL_PATHS: { id: string; relPath: string; maxChars: number }[] = [
  { id: "motion-craft", relPath: ".agent/skills/motion-craft/SKILL.md", maxChars: 4000 },
  { id: "remotion-timing", relPath: ".agents/skills/remotion-markup/timing.md", maxChars: 1800 },
  { id: "remotion-transitions", relPath: ".agents/skills/remotion-markup/transitions.md", maxChars: 1400 },
  { id: "remotion-text-highlights", relPath: ".agents/skills/remotion-markup/text-highlights.md", maxChars: 1200 },
]

function stripFrontmatter(md: string): string {
  return md.replace(/^---[\s\S]*?---\s*/, "").trim()
}

export function loadPipelineSkills(ids?: string[]): LoadedSkill[] {
  const wanted = ids ? new Set(ids) : null
  const out: LoadedSkill[] = []
  for (const s of PIPELINE_SKILL_PATHS) {
    if (wanted && !wanted.has(s.id)) continue
    const full = resolve(s.relPath)
    if (!existsSync(full)) continue
    const raw = stripFrontmatter(readFileSync(full, "utf8"))
    const content = raw.length > s.maxChars ? `${raw.slice(0, s.maxChars).trim()}\n...` : raw
    out.push({ id: s.id, path: s.relPath, content })
  }
  return out
}

export function formatSkillsPrompt(ids?: string[]): string {
  const skills = loadPipelineSkills(ids)
  if (skills.length === 0) return ""
  return skills.map((s) => `### SKILL: ${s.id}\n${s.content}`).join("\n\n")
}
