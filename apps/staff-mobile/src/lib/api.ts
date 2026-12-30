import * as SecureStore from "expo-secure-store";

const ACCESS_KEY = "df_staff_access_token";
const REFRESH_KEY = "df_staff_refresh_token";
const API_BASE =
  (globalThis as { process?: { env?: Record<string, string> } }).process?.env
    ?.EXPO_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export async function saveTokens(accessToken: string, refreshToken: string) {
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
}

export async function clearTokens() {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export async function getAccessToken() {
  return SecureStore.getItemAsync(ACCESS_KEY);
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
    if (refreshToken) {
      const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (refreshRes.ok) {
        const refreshJson = await refreshRes.json();
        await saveTokens(refreshJson.data.accessToken, refreshJson.data.refreshToken);
        headers.Authorization = `Bearer ${refreshJson.data.accessToken}`;
        res = await fetch(`${API_BASE}${path}`, { ...options, headers });
      }
    }
  }

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || `Request failed (${res.status})`);
  }
  return json.data as T;
}
