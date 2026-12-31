
import { api } from "@/lib/api";
import type { User } from "@/types/auth";

export async function getUsers(): Promise<User[]> {
  const { data } = await api.get<User[]>("/users/");
  return data;
}
