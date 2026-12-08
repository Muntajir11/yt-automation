import { mkdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

const MAGIC = Buffer.from("YFB1")

export interface BundleEntry {
  name: string
  data: Buffer
}

/**
 * Tiny zero-dependency binary bundle for passing multiple media files (e.g. scene images)
 * as a single checksummed artifact between stages.
 * Format: "YFB1" + uint32(count) + repeated [uint32(nameLen), nameUtf8, uint32(dataLen), data].
 */
export function packBundle(entries: BundleEntry[]): Buffer {
  const parts: Buffer[] = [MAGIC]
  const count = Buffer.alloc(4)
  count.writeUInt32BE(entries.length, 0)
  parts.push(count)

  for (const e of entries) {
    if (!e.name || e.name.includes("..") || e.name.startsWith("/")) {
      throw new Error(`invalid bundle entry name: "${e.name}"`)
    }
    const nameBuf = Buffer.from(e.name, "utf8")
    const nameLen = Buffer.alloc(4)
    nameLen.writeUInt32BE(nameBuf.length, 0)
    const dataLen = Buffer.alloc(4)
    dataLen.writeUInt32BE(e.data.length, 0)
    parts.push(nameLen, nameBuf, dataLen, e.data)
  }
  return Buffer.concat(parts)
}

export function unpackBundle(buf: Buffer): Map<string, Buffer> {
  if (buf.length < 8 || !buf.subarray(0, 4).equals(MAGIC)) {
    throw new Error("invalid bundle header")
  }
  let offset = 4
  const count = buf.readUInt32BE(offset)
  offset += 4
  const out = new Map<string, Buffer>()

  for (let i = 0; i < count; i++) {
    if (offset + 4 > buf.length) throw new Error("truncated bundle (name length)")
    const nameLen = buf.readUInt32BE(offset)
    offset += 4
    if (offset + nameLen + 4 > buf.length) throw new Error("truncated bundle (name)")
    const name = buf.subarray(offset, offset + nameLen).toString("utf8")
    offset += nameLen
    const dataLen = buf.readUInt32BE(offset)
    offset += 4
    if (offset + dataLen > buf.length) throw new Error("truncated bundle (data)")
    out.set(name, Buffer.from(buf.subarray(offset, offset + dataLen)))
    offset += dataLen
  }
  return out
}

export async function extractBundleToDir(buf: Buffer, dir: string): Promise<Map<string, string>> {
  const map = unpackBundle(buf)
  const paths = new Map<string, string>()
  for (const [name, data] of map) {
    const dest = join(dir, name)
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, data)
    paths.set(name, dest)
  }
  return paths
}
