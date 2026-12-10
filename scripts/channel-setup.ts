// Channel branding through the YouTube API, using the token saved by the dashboard's Connect YouTube.
//   node --env-file=.env --import tsx scripts/channel-setup.ts info
//   node --env-file=.env --import tsx scripts/channel-setup.ts apply <banner.png> <description.txt> <keywords.txt>
// "apply" changes ONLY the banner, description and keywords; country, language and everything else are kept as they are.
import { readFile } from "node:fs/promises"
import { googleAccessToken } from "../src/modules/youtube/uploader.js"

const [mode, bannerPath, descPath, kwPath] = process.argv.slice(2)
const token = await googleAccessToken()
const auth = { authorization: `Bearer ${token}` }

const res = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet,brandingSettings,statistics&mine=true", { headers: auth })
if (!res.ok) throw new Error(`channels.list HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`)
const ch = ((await res.json()) as { items?: Record<string, any>[] }).items?.[0]
if (!ch) throw new Error("no channel found for this Google account")

if (mode === "info") {
  console.log(JSON.stringify({
    id: ch.id,
    title: ch.snippet?.title,
    handle: ch.snippet?.customUrl,
    description: ch.brandingSettings?.channel?.description ?? "",
    keywords: ch.brandingSettings?.channel?.keywords ?? "",
    country: ch.brandingSettings?.channel?.country,
    defaultLanguage: ch.brandingSettings?.channel?.defaultLanguage,
    hasBanner: Boolean(ch.brandingSettings?.image?.bannerExternalUrl),
    subscribers: ch.statistics?.subscriberCount,
    videos: ch.statistics?.videoCount,
  }, null, 2))
  process.exit(0)
}

if (mode !== "apply" || !bannerPath || !descPath || !kwPath) throw new Error("usage: channel-setup.ts info | apply <banner.png> <description.txt> <keywords.txt>")

// 1. Upload the banner image; YouTube returns a URL to attach to the channel.
const img = await readFile(bannerPath)
const up = await fetch("https://www.googleapis.com/upload/youtube/v3/channelBanners/insert?uploadType=media", {
  method: "POST",
  headers: { ...auth, "content-type": bannerPath.endsWith(".png") ? "image/png" : "image/jpeg" },
  body: new Uint8Array(img),
})
if (!up.ok) throw new Error(`banner upload HTTP ${up.status}: ${(await up.text()).slice(0, 300)}`)
const bannerUrl = ((await up.json()) as { url?: string }).url
if (!bannerUrl) throw new Error("banner upload returned no URL")

// 2. Update brandingSettings, keeping every existing channel field except description and keywords.
const branding = ch.brandingSettings ?? {}
const body = {
  id: ch.id,
  brandingSettings: {
    ...branding,
    channel: {
      ...(branding.channel ?? {}),
      description: (await readFile(descPath, "utf8")).trim().slice(0, 1000),
      keywords: (await readFile(kwPath, "utf8")).trim().slice(0, 500),
    },
    image: { ...(branding.image ?? {}), bannerExternalUrl: bannerUrl },
  },
}
const upd = await fetch("https://www.googleapis.com/youtube/v3/channels?part=brandingSettings", {
  method: "PUT",
  headers: { ...auth, "content-type": "application/json" },
  body: JSON.stringify(body),
})
if (!upd.ok) throw new Error(`channels.update HTTP ${upd.status}: ${(await upd.text()).slice(0, 400)}`)
console.log("Applied: banner, description, keywords. Country and language unchanged.")
