export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface Options { method?: string; token?: string | null; body?: unknown }

export async function api<T>(path: string, { method = "GET", token, body }: Options = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: "include",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Serveur injoignable. Vérifie que le backend est lancé.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = (data as { detail?: unknown }).detail;
    const message =
      typeof detail === "string" ? detail
      : detail && typeof detail === "object" && "error" in detail ? String((detail as { error: unknown }).error)
      : "Requête refusée (données invalides).";
    throw new ApiError(response.status, message);
  }
  return data as T;
}

export const errorText = (error: unknown): string =>
  error instanceof Error ? error.message : "Erreur inattendue.";
