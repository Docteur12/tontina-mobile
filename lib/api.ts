// URL du backend Next.js
// En dev local : IP de ta machine sur le réseau WiFi (pas localhost)
// En production : "https://tontinamarket.com"
export const API_BASE_URL = "http://192.168.1.1:3000"; // ← change par ton IP locale

export async function apiFetch<T>(
  path: string,
  options?: RequestInit & { token?: string }
): Promise<T> {
  const { token, ...rest } = options ?? {};
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(rest.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any)?.error ?? `API error ${res.status}`);
  }
  return res.json();
}
