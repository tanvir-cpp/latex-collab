import { io } from "socket.io-client";
import { api } from "./api";

export const SOCKET_URL = (
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

export const COLLAB_URL = `${SOCKET_URL.replace(/^http/, "ws")}/collab`;

export async function socketToken() {
  const { token } = await api.get<{ token: string }>("/auth/socket-token");
  return token;
}

export function connectChat() {
  return io(`${SOCKET_URL}/chat`, {
    transports: ["websocket"],
    auth: (provide) => {
      socketToken().then((token) => provide({ token }));
    },
  });
}
