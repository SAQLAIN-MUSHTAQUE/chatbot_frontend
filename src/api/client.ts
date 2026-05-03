import type { AuthResponse, TokenPair } from '../types/auth'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'

interface AuthHandlerConfig {
  getTokens: () => TokenPair | null
  saveTokens: (tokens: TokenPair) => void
  onUnauthorized: () => void
}

let handlers: AuthHandlerConfig | null = null
let refreshInFlight: Promise<TokenPair | null> | null = null

export function setAuthHandlers(nextHandlers: AuthHandlerConfig) {
  handlers = nextHandlers
}

function buildHeaders(initHeaders?: HeadersInit, accessToken?: string): Headers {
  const headers = new Headers(initHeaders ?? {})
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  return headers
}

async function refreshTokens(): Promise<TokenPair | null> {
  if (!handlers) {
    return null
  }

  if (refreshInFlight) {
    return refreshInFlight
  }

  refreshInFlight = (async () => {
    const tokens = handlers?.getTokens()
    if (!tokens?.refreshToken) {
      return null
    }

    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ refresh_token: tokens.refreshToken }),
    })

    if (!response.ok) {
      handlers?.onUnauthorized()
      return null
    }

    const authPayload = (await response.json()) as AuthResponse
    const nextTokens = {
      accessToken: authPayload.access_token,
      refreshToken: authPayload.refresh_token,
    }
    handlers?.saveTokens(nextTokens)
    return nextTokens
  })()

  const value = await refreshInFlight
  refreshInFlight = null
  return value
}

interface ApiFetchOptions extends RequestInit {
  withAuth?: boolean
  rawResponse?: boolean
  retryOnUnauthorized?: boolean
}

export async function apiFetch<TResponse = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<TResponse> {
  const { withAuth = true, rawResponse = false, retryOnUnauthorized = true, ...init } = options
  const tokens = handlers?.getTokens() ?? null

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: buildHeaders(init.headers, withAuth ? tokens?.accessToken : undefined),
  })

  if (response.status === 401 && withAuth && retryOnUnauthorized) {
    const refreshedTokens = await refreshTokens()
    if (!refreshedTokens) {
      throw new Error('Unauthorized')
    }

    const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: buildHeaders(init.headers, refreshedTokens.accessToken),
    })

    if (!retryResponse.ok) {
      if (retryResponse.status === 401) {
        handlers?.onUnauthorized()
      }
      throw new Error(await retryResponse.text())
    }

    if (rawResponse) {
      return retryResponse as TResponse
    }
    if (retryResponse.status === 204) {
      return undefined as TResponse
    }
    return (await retryResponse.json()) as TResponse
  }

  if (!response.ok) {
    if (response.status === 401) {
      handlers?.onUnauthorized()
    }
    throw new Error(await response.text())
  }

  if (rawResponse) {
    return response as TResponse
  }

  if (response.status === 204) {
    return undefined as TResponse
  }

  return (await response.json()) as TResponse
}
