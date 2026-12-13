const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const API_BASE_URL = configuredApiUrl.replace(/\/$/, "");

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init.headers
    }
  });

  const payload = await response.json().catch(() => null) as
    | { data?: T; error?: { message?: string }; message?: string }
    | null;

  if (!response.ok) {
    throw new Error(payload?.error?.message ?? payload?.message ?? "İstek tamamlanamadı.");
  }

  return (payload?.data ?? payload) as T;
}
