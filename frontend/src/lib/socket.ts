import { api } from "./api";

export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

export const COLLAB_URL = `${SOCKET_URL.replace(/^http/, "ws")}/collab`;

export async function socketToken() {
  const { token } = await api.get<{ token: string }>("/auth/socket-token");
  return token;
}
