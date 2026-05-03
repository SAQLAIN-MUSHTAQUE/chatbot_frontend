import { jwtDecode } from 'jwt-decode'
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import * as authApi from '../api/auth'
import { setAuthHandlers } from '../api/client'
import type { AuthUser, TokenPair } from '../types/auth'

const STORAGE_KEYS = {
  accessToken: 'chatbot_access_token',
  refreshToken: 'chatbot_refresh_token',
  userId: 'chatbot_user_id',
  username: 'chatbot_username',
  deviceId: 'chatbot_device_id',
}

interface LoginArgs {
  email: string
  password: string
}

interface RegisterArgs {
  username: string
  email: string
  password: string
}

interface AuthContextValue {
  user: AuthUser | null
  tokens: TokenPair | null
  isAuthenticated: boolean
  isBootstrapping: boolean
  login: (args: LoginArgs) => Promise<void>
  register: (args: RegisterArgs) => Promise<void>
  logout: () => Promise<void>
  logoutAll: () => Promise<void>
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function decodeTokenExp(token: string): number | null {
  try {
    const payload = jwtDecode<{ exp?: number }>(token)
    return payload.exp ?? null
  } catch {
    return null
  }
}

function tokenExpiresSoon(token: string, seconds = 60): boolean {
  const exp = decodeTokenExp(token)
  if (!exp) {
    return true
  }
  const now = Math.floor(Date.now() / 1000)
  return exp - now < seconds
}

function getOrCreateDeviceId() {
  const existing = localStorage.getItem(STORAGE_KEYS.deviceId)
  if (existing) {
    return existing
  }
  const nextValue = crypto.randomUUID()
  localStorage.setItem(STORAGE_KEYS.deviceId, nextValue)
  return nextValue
}

function readStoredAuth(): { user: AuthUser | null; tokens: TokenPair | null } {
  const accessToken = localStorage.getItem(STORAGE_KEYS.accessToken)
  const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken)
  const userId = localStorage.getItem(STORAGE_KEYS.userId)
  const username = localStorage.getItem(STORAGE_KEYS.username)

  if (!accessToken || !refreshToken || !userId || !username) {
    return { user: null, tokens: null }
  }

  return {
    user: { userId, username },
    tokens: { accessToken, refreshToken },
  }
}

function clearStoredAuth() {
  localStorage.removeItem(STORAGE_KEYS.accessToken)
  localStorage.removeItem(STORAGE_KEYS.refreshToken)
  localStorage.removeItem(STORAGE_KEYS.userId)
  localStorage.removeItem(STORAGE_KEYS.username)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [tokens, setTokens] = useState<TokenPair | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const tokensRef = useRef<TokenPair | null>(null)

  const persistAuth = useCallback((nextUser: AuthUser, nextTokens: TokenPair) => {
    localStorage.setItem(STORAGE_KEYS.userId, nextUser.userId)
    localStorage.setItem(STORAGE_KEYS.username, nextUser.username)
    localStorage.setItem(STORAGE_KEYS.accessToken, nextTokens.accessToken)
    localStorage.setItem(STORAGE_KEYS.refreshToken, nextTokens.refreshToken)

    setUser(nextUser)
    setTokens(nextTokens)
    tokensRef.current = nextTokens
  }, [])

  const clearAuth = useCallback(() => {
    clearStoredAuth()
    setUser(null)
    setTokens(null)
    tokensRef.current = null
    window.location.href = '/login'
  }, [])

  useEffect(() => {
    tokensRef.current = tokens
  }, [tokens])

  useEffect(() => {
    setAuthHandlers({
      getTokens: () => tokensRef.current,
      saveTokens: (nextTokens) => {
        const current = user
        if (!current) {
          return
        }
        persistAuth(current, nextTokens)
      },
      onUnauthorized: () => {
        clearAuth()
      },
    })
  }, [clearAuth, persistAuth, user])

  useEffect(() => {
    const bootstrap = async () => {
      const stored = readStoredAuth()
      if (!stored.tokens || !stored.user) {
        setIsBootstrapping(false)
        return
      }

      persistAuth(stored.user, stored.tokens)
      getOrCreateDeviceId()

      if (tokenExpiresSoon(stored.tokens.accessToken, 60)) {
        try {
          const refreshed = await authApi.refresh(stored.tokens.refreshToken)
          persistAuth(
            { userId: refreshed.user_id, username: refreshed.username },
            {
              accessToken: refreshed.access_token,
              refreshToken: refreshed.refresh_token,
            },
          )
        } catch {
          clearAuth()
        }
      }

      setIsBootstrapping(false)
    }

    void bootstrap()
  }, [clearAuth, persistAuth])

  const login = useCallback(
    async ({ email, password }: LoginArgs) => {
      const response = await authApi.login({
        email,
        password,
        device_id: getOrCreateDeviceId(),
      })
      persistAuth(
        { userId: response.user_id, username: response.username },
        { accessToken: response.access_token, refreshToken: response.refresh_token },
      )
    },
    [persistAuth],
  )

  const register = useCallback(
    async ({ username, email, password }: RegisterArgs) => {
      const response = await authApi.register({
        username,
        email,
        password,
        device_id: getOrCreateDeviceId(),
      })
      persistAuth(
        { userId: response.user_id, username: response.username },
        { accessToken: response.access_token, refreshToken: response.refresh_token },
      )
    },
    [persistAuth],
  )

  const logout = useCallback(async () => {
    try {
      if (tokensRef.current?.refreshToken) {
        await authApi.logout(tokensRef.current.refreshToken)
      }
    } finally {
      clearAuth()
    }
  }, [clearAuth])

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll()
    } finally {
      clearAuth()
    }
  }, [clearAuth])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      tokens,
      isAuthenticated: Boolean(user && tokens),
      isBootstrapping,
      login,
      register,
      logout,
      logoutAll,
    }),
    [isBootstrapping, login, logout, logoutAll, register, tokens, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
