import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { DASHBOARD_HTML } from "../src/ui.js"

describe("dashboard", () => {
  test("its inline script is valid JavaScript (a stray escape here leaves the page stuck on 'loading...')", () => {
    const scripts = [...DASHBOARD_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]!)
    assert.ok(scripts.length >= 1)
    for (const code of scripts) assert.doesNotThrow(() => new Function(code))
  })
})
