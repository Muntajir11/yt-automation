import { createHash } from "node:crypto"
import { createReadStream } from "node:fs"
import { extname } from "node:path"

/** Where artifact bytes live. Postgres only stores the key. */
export interface Storage {
  readonly driver: string
  put(key: string, data: Buffer, contentType: string): Promise<void>
  get(key: string): Promise<Buffer>
  putFile(key: string, filePath: string, contentType: string): Promise<void>
  getFile(key: string, destPath: string): Promise<void>
  delete(key: string): Promise<void>
  /** Cheap reachability check for /ready. */
  ping(): Promise<void>
}

const TYPES: Record<string, string> = {
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".json": "application/json",
  ".srt": "application/x-subrip",
  ".vtt": "text/vtt",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
}

export function guessContentType(name: string): string {
  return TYPES[extname(name).toLowerCase()] ?? "application/octet-stream"
}

export function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex")
}

export function sha256File(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256")
    createReadStream(path)
      .on("data", (chunk) => hash.update(chunk))
      .on("end", () => resolve(hash.digest("hex")))
      .on("error", reject)
  })
}
