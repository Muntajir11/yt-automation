import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, resolve, sep } from "node:path"
import type { Storage } from "./storage.js"

/** Files on local disk. For tests and laptop development. */
export class LocalStorage implements Storage {
  readonly driver = "local"
  private readonly root: string

  constructor(root: string) {
    this.root = resolve(root)
  }

  private path(key: string): string {
    const full = resolve(this.root, key)
    if (full !== this.root && !full.startsWith(this.root + sep)) throw new Error(`storage key escapes root: ${key}`)
    return full
  }

  async put(key: string, data: Buffer): Promise<void> {
    const p = this.path(key)
    await mkdir(dirname(p), { recursive: true })
    await writeFile(p, data)
  }

  async get(key: string): Promise<Buffer> {
    return readFile(this.path(key))
  }

  async putFile(key: string, filePath: string): Promise<void> {
    const p = this.path(key)
    await mkdir(dirname(p), { recursive: true })
    await copyFile(filePath, p)
  }

  async getFile(key: string, destPath: string): Promise<void> {
    await mkdir(dirname(destPath), { recursive: true })
    await copyFile(this.path(key), destPath)
  }

  async delete(key: string): Promise<void> {
    await rm(this.path(key), { force: true })
  }

  async ping(): Promise<void> {
    await mkdir(this.root, { recursive: true })
  }
}
