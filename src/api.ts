import type { AuthResponse, OtpRequestResponse, User } from './types';

// Physical devices must use the computer's LAN IP in .env, e.g. http://192.168.1.10:8081.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8081').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(`API se connect nahi ho saka (${API_URL})`, 0);
  }

  const text = await response.text();
  let payload: any = null;
  if (text) {
    try { payload = JSON.parse(text); } catch { payload = text; }
  }
  if (!response.ok) {
    throw new ApiError(payload?.message || 'Request failed', response.status, payload?.code);
  }
  return (payload?.data ?? payload) as T;
}

export const requestOtp = (identifier: string) =>
  request<OtpRequestResponse>('/api/v1/auth/otp/request', {
    method: 'POST', body: JSON.stringify({ identifier, phone: identifier }),
  });

export const verifyOtp = (identifier: string, code: string) =>
  request<AuthResponse>('/api/v1/auth/otp/verify', {
    method: 'POST', body: JSON.stringify({ identifier, phone: identifier, code }),
  });

export const getMe = (token: string) => request<User>('/api/v1/me', {}, token);
