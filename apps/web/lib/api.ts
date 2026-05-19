const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type AuthSession = {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    organizationId: string;
    role: string;
  };
};

export async function api<T>(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("lb_token") : null;
  const response = await fetch(`${API_URL}/v1${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? "Request failed");
  return payload.data as T;
}

export function saveSession(session: AuthSession) {
  localStorage.setItem("lb_user", JSON.stringify(session.user));
}

export function getStoredUser() {
  if (typeof window === "undefined") return null;
  const value = localStorage.getItem("lb_user");
  return value ? (JSON.parse(value) as AuthSession["user"]) : null;
}
