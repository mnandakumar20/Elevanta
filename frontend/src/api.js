const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const API_BASE_URL = (
  configuredApiBaseUrl ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "")
).replace(/\/+$/, "");

export async function apiRequest(path, { method = "GET", token, body } = {}) {
  if (!API_BASE_URL) {
    const error = new Error("The backend URL is not configured. Set VITE_API_BASE_URL.");
    error.status = 0;
    throw error;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    const error = new Error("Unable to reach the Elevanta backend. Check that it is running.");
    error.status = 0;
    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.message || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }

  return result;
}
