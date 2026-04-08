/**
 * Meta Graph API client wrapper
 * PAD-47 — Meta API: infrastructure OAuth + Webhooks
 *
 * Env vars required:
 *   META_APP_ID                — App ID de la Meta App
 *   META_APP_SECRET            — App Secret de la Meta App
 *   META_WEBHOOK_VERIFY_TOKEN  — Token random para verificar webhook
 *   META_PAGE_ACCESS_TOKEN     — (opcional) token estático para dev
 *   META_INSTAGRAM_ACCOUNT_ID  — ID de la cuenta de Instagram Business
 *   META_MOCK                  — "true" para desarrollo sin llamadas reales
 */

const GRAPH_BASE = 'https://graph.facebook.com/v19.0'
const MOCK_MODE = process.env.META_MOCK === 'true'

// ─── Rate limiter ────────────────────────────────────────────────────────────
// Meta Graph API: ~200 calls/hour por user token (conservativo: límite a 180)
const rateLimiter = {
  calls: 0,
  resetAt: Date.now() + 3_600_000,
  check() {
    const now = Date.now()
    if (now > this.resetAt) {
      this.calls = 0
      this.resetAt = now + 3_600_000
    }
    if (this.calls >= 180) {
      throw new Error('Meta API rate limit approaching — throttle requests')
    }
    this.calls++
  },
}

// ─── Fetch con retry + exponential backoff ───────────────────────────────────
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = 3
): Promise<Response> {
  let lastError: unknown
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url, options)
      // Retry en 429 (rate limit) o 5xx (server errors)
      if ((res.status === 429 || res.status >= 500) && attempt < retries - 1) {
        const backoffMs = Math.pow(2, attempt) * 1_000
        await new Promise((r) => setTimeout(r, backoffMs))
        continue
      }
      return res
    } catch (err) {
      lastError = err
      if (attempt < retries - 1) {
        await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 1_000))
      }
    }
  }
  throw lastError ?? new Error('fetchWithRetry exhausted')
}

// ─── Llamada genérica al Graph API ──────────────────────────────────────────
async function callGraph<T>(
  path: string,
  accessToken: string,
  opts: RequestInit = {}
): Promise<T> {
  if (MOCK_MODE) {
    console.log('[Meta API MOCK]', opts.method ?? 'GET', path)
    return {} as T
  }
  rateLimiter.check()
  const sep = path.includes('?') ? '&' : '?'
  const url = `${GRAPH_BASE}${path}${sep}access_token=${accessToken}`
  const res = await fetchWithRetry(url, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers as Record<string, string>),
    },
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(`Meta API ${res.status}: ${JSON.stringify(data)}`)
  }
  return data as T
}

// ─── Tipos ───────────────────────────────────────────────────────────────────

export interface MetaMessage {
  id: string
  message: string
  from: { id: string; name?: string }
  created_time: string
}

export interface MetaComment {
  id: string
  message: string
  from: { id: string; name?: string }
  timestamp: string
}

export interface MetaMention {
  id: string
  caption?: string
  media_type: string
  timestamp: string
}

// ─── Funciones de API ────────────────────────────────────────────────────────

export async function getMessages(
  accessToken: string,
  igAccountId: string
): Promise<MetaMessage[]> {
  const data = await callGraph<{ data: MetaMessage[] }>(
    `/${igAccountId}/messages?fields=id,message,from,created_time`,
    accessToken
  )
  return data.data ?? []
}

export async function sendMessage(
  accessToken: string,
  igAccountId: string,
  recipientId: string,
  text: string
): Promise<{ id: string }> {
  return callGraph<{ id: string }>(
    `/${igAccountId}/messages`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text },
      }),
    }
  )
}

export async function replyComment(
  accessToken: string,
  commentId: string,
  message: string
): Promise<{ id: string }> {
  return callGraph<{ id: string }>(
    `/${commentId}/replies`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ message }),
    }
  )
}

export async function getComments(
  accessToken: string,
  mediaId: string
): Promise<MetaComment[]> {
  const data = await callGraph<{ data: MetaComment[] }>(
    `/${mediaId}/comments?fields=id,message,from,timestamp`,
    accessToken
  )
  return data.data ?? []
}

export async function getMentions(
  accessToken: string,
  igAccountId: string
): Promise<MetaMention[]> {
  const data = await callGraph<{ data: MetaMention[] }>(
    `/${igAccountId}/tags?fields=id,caption,media_type,timestamp`,
    accessToken
  )
  return data.data ?? []
}

// ─── OAuth helpers ───────────────────────────────────────────────────────────

export function buildAuthUrl(redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID!,
    redirect_uri: redirectUri,
    scope: 'instagram_basic,instagram_manage_messages,instagram_manage_comments,pages_show_list',
    response_type: 'code',
    state,
  })
  return `https://www.facebook.com/v19.0/dialog/oauth?${params}`
}

export async function exchangeCodeForToken(
  code: string,
  redirectUri: string
): Promise<{ access_token: string; token_type: string; expires_in?: number }> {
  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID!,
    client_secret: process.env.META_APP_SECRET!,
    redirect_uri: redirectUri,
    code,
  })
  const res = await fetchWithRetry(
    `${GRAPH_BASE}/oauth/access_token?${params}`,
    {}
  )
  const data = await res.json()
  if (!res.ok) throw new Error(`Token exchange failed: ${JSON.stringify(data)}`)
  return data
}

export async function getLongLivedToken(
  shortToken: string
): Promise<{ access_token: string; expires_in: number }> {
  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: process.env.META_APP_ID!,
    client_secret: process.env.META_APP_SECRET!,
    fb_exchange_token: shortToken,
  })
  const res = await fetchWithRetry(
    `${GRAPH_BASE}/oauth/access_token?${params}`,
    {}
  )
  const data = await res.json()
  if (!res.ok) throw new Error(`Long-lived token exchange failed: ${JSON.stringify(data)}`)
  return data
}
