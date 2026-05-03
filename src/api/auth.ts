import { apiFetch } from './client'
import type { AuthResponse } from '../types/auth'

interface RegisterPayload {
  username: string
  email: string
  password: string
  device_id?: string
}

interface LoginPayload {
  email: string
  password: string
  device_id?: string
}

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    withAuth: false,
    body: JSON.stringify(payload),
  })
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    withAuth: false,
    body: JSON.stringify(payload),
  })
}

export async function refresh(refreshToken: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/refresh', {
    method: 'POST',
    withAuth: false,
    body: JSON.stringify({ refresh_token: refreshToken }),
  })
}

export async function logout(refreshToken: string): Promise<void> {
  await apiFetch('/auth/logout', {
    method: 'POST',
    withAuth: false,
    body: JSON.stringify({ refresh_token: refreshToken }),
  })
}

export async function logoutAll(): Promise<void> {
  await apiFetch('/auth/logout-all', {
    method: 'POST',
    withAuth: true,
  })
}
