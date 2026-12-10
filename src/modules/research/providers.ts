import { StageError } from "../../kernel/errors.js"
import type { SearchHit, SearchOptions, SearchProvider } from "./types.js"

const DEFAULT_UA = "YouTubeFactory/1.0 (https://github.com/Muntajir11/yt-automation)"

interface WikiSearchResponse {
  query?: {
    search?: { pageid: number; title: string; snippet?: string }[]
  }
}

interface WikiExtractResponse {
  query?: {
    pages?: Record<string, { pageid: number; title: string; extract?: string; fullurl?: string }>
  }
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Free factual search via Wikipedia's public Action API.
 * Fetches top search matches and their plain-text intro extracts.
 */
export function createWikipediaProvider(opts: { fetchImpl?: typeof fetch; userAgent?: () => string } = {}): SearchProvider {
  const fetchImpl = opts.fetchImpl ?? fetch
  const getUa = opts.userAgent ?? (() => (process.env.WIKIMEDIA_USER_AGENT ?? "").trim() || DEFAULT_UA)

  return {
    async search(query: string, searchOpts: SearchOptions = {}): Promise<SearchHit[]> {
      const limit = Math.min(Math.max(searchOpts.limit ?? 3, 1), 10)
      const headers = { "user-agent": getUa(), accept: "application/json" }

      const searchUrl = new URL("https://en.wikipedia.org/w/api.php")
      searchUrl.searchParams.set("action", "query")
      searchUrl.searchParams.set("list", "search")
      searchUrl.searchParams.set("srsearch", query)
      searchUrl.searchParams.set("srlimit", String(limit))
      searchUrl.searchParams.set("format", "json")

      const res = await fetchImpl(searchUrl, { headers, signal: searchOpts.signal })
      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500
        throw new StageError(`Wikipedia search HTTP ${res.status}`, retryable)
      }
      const data = (await res.json()) as WikiSearchResponse
      const results = data.query?.search ?? []
      if (results.length === 0) return []

      // Fetch plain-text extracts for those page IDs in a single call.
      const pageIds = results.map((r) => r.pageid).join("|")
      const extractUrl = new URL("https://en.wikipedia.org/w/api.php")
      extractUrl.searchParams.set("action", "query")
      extractUrl.searchParams.set("pageids", pageIds)
      extractUrl.searchParams.set("prop", "extracts|info")
      extractUrl.searchParams.set("explaintext", "1")
      extractUrl.searchParams.set("exchars", "3500")
      extractUrl.searchParams.set("inprop", "url")
      extractUrl.searchParams.set("format", "json")

      let pages: Record<string, { title: string; extract?: string; fullurl?: string }> = {}
      const extRes = await fetchImpl(extractUrl, { headers, signal: searchOpts.signal })
      if (extRes.ok) {
        const extData = (await extRes.json()) as WikiExtractResponse
        pages = extData.query?.pages ?? {}
      }

      return results.map((r) => {
        const p = pages[String(r.pageid)]
        const url = p?.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(r.title.replace(/ /g, "_"))}`
        const snippet = (p?.extract && p.extract.trim()) || stripHtml(r.snippet ?? "")
        return { title: r.title, url, snippet, source: "wikipedia" }
      })
    },
  }
}

interface BraveWebResponse {
  web?: { results?: { title?: string; url?: string; description?: string }[] }
}

/**
 * Optional Brave Search provider. Enable via workspace setting `providers.search = ["brave", "wikipedia"]`
 * once BRAVE_SEARCH_API_KEY is set.
 */
export function createBraveProvider(opts: { apiKey?: () => string; fetchImpl?: typeof fetch } = {}): SearchProvider {
  const getKey = opts.apiKey ?? (() => (process.env.BRAVE_SEARCH_API_KEY ?? "").trim())
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async search(query: string, searchOpts: SearchOptions = {}): Promise<SearchHit[]> {
      const key = getKey()
      if (!key) throw new StageError("BRAVE_SEARCH_API_KEY is not set", false)

      const limit = Math.min(Math.max(searchOpts.limit ?? 4, 1), 10)
      const url = new URL("https://api.search.brave.com/res/v1/web/search")
      url.searchParams.set("q", query)
      url.searchParams.set("count", String(limit))

      const res = await fetchImpl(url, {
        headers: { accept: "application/json", "x-subscription-token": key },
        signal: searchOpts.signal,
      })
      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500
        throw new StageError(`Brave Search HTTP ${res.status}`, retryable)
      }
      const data = (await res.json()) as BraveWebResponse
      return (data.web?.results ?? [])
        .filter((r) => r.title && r.url)
        .map((r) => ({
          title: r.title!.trim(),
          url: r.url!.trim(),
          snippet: stripHtml(r.description ?? ""),
          source: "brave",
        }))
    },
  }
}


const ARTICLE_UA = "Mozilla/5.0 (compatible; yt-automation/0.1; +research)"

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&mdash;/g, "-")
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCharCode(Number(n)))
}

/** Pulls readable paragraph text out of an HTML page. Pure and unit-tested; no dependencies. */
export function extractArticleText(html: string, maxChars = 4000): string {
  const cleaned = html
    .replace(/<(script|style|noscript|nav|footer|aside|form|header|svg|figure)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
  const paras = [...cleaned.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => decodeEntities(m[1]!.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim())
    .filter((p) => p.length >= 70 && !/^(subscribe|sign up|advertisement|cookie|copyright)/i.test(p))
  let out = ""
  for (const p of paras) {
    if (out.length + p.length > maxChars) break
    out += (out ? "\n" : "") + p
  }
  return out
}

/** Fetches a news article and returns its text, or null when it is blocked, not HTML, or too short. */
export async function fetchArticleText(url: string, opts: { fetchImpl?: typeof fetch; signal?: AbortSignal } = {}): Promise<string | null> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 15_000)
  const onAbort = () => ctl.abort()
  opts.signal?.addEventListener("abort", onAbort, { once: true })
  try {
    const res = await fetchImpl(url, { headers: { "user-agent": ARTICLE_UA, accept: "text/html,*/*" }, signal: ctl.signal, redirect: "follow" })
    if (!res.ok) return null
    if (!/html/i.test(res.headers.get("content-type") ?? "html")) return null
    const text = extractArticleText(await res.text())
    return text.length >= 400 ? text : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    opts.signal?.removeEventListener("abort", onAbort)
  }
}
