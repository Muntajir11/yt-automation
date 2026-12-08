/**
 * Capability contract for `search`. Swap Wikipedia for Brave (or another source)
 * via workspace setting `providers.search` without touching stage code.
 */

export interface SearchHit {
  title: string
  url: string
  snippet: string
  source: string
}

export interface SearchOptions {
  limit?: number
  signal?: AbortSignal
}

export interface SearchProvider {
  search(query: string, opts?: SearchOptions): Promise<SearchHit[]>
}
