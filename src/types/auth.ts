export interface AuthResponse {
  access_token: string
  refresh_token: string
  token_type: string
  user_id: string
  username: string
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

export interface AuthUser {
  userId: string
  username: string
}
