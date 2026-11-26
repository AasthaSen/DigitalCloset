import { supabase } from "./supabase";
import type { ClothingItem, ItemInput } from "../types/api";

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!apiUrl) throw new Error("Set EXPO_PUBLIC_API_URL in mobile/.env.");
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("Your session has expired. Please sign in again.");

  const response = await fetch(`${apiUrl}/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    const body: unknown = await response.json().catch(() => null);
    if (body && typeof body === "object" && "detail" in body && typeof body.detail === "string") {
      message = body.detail;
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const wardrobeApi = {
  list: () => request<ClothingItem[]>("/wardrobe"),
  create: (item: ItemInput) =>
    request<ClothingItem>("/wardrobe", { method: "POST", body: JSON.stringify(item) }),
  update: (id: string, item: ItemInput) =>
    request<ClothingItem>(`/wardrobe/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(item),
    }),
  remove: (id: string) =>
    request<void>(`/wardrobe/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
