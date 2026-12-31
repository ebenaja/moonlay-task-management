
import { api, TOKEN_KEY } from "@/lib/api";
import type {
  LoginRequest,
  LoginResponse,
  User,
} from "@/types/auth";

export async function login(
  payload: LoginRequest
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>(
    "/auth/login",
    payload
  );

  sessionStorage.setItem(TOKEN_KEY, data.access_token);

  return data;
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await api.get<User>("/auth/me");

  return data;
}

export function logout(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}
