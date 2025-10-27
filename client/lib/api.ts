const BASE = import.meta.env.VITE_API_URL || "";

async function request(path: string, opts: RequestInit = {}) {
  if (!BASE) throw new Error("VITE_API_URL not configured");
  const url = `${BASE.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export async function list() {
  return request("/items");
}

export async function get(id: string) {
  return request(`/items/${encodeURIComponent(id)}`);
}

export async function create(item: any) {
  return request(`/items`, { method: "POST", body: JSON.stringify(item) });
}

export async function update(id: string, patch: any) {
  return request(`/items/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) });
}

export async function remove(id: string) {
  return request(`/items/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export default { list, get, create, update, remove };
