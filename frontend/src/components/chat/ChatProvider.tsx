"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import useSWR from "swr";
import type { Socket } from "socket.io-client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api } from "@/lib/api";
import { connectChat } from "@/lib/socket";
import type { ChatMessage } from "@/types";

const TYPING_SHOWN_MS = 3000;
const TYPING_SEND_EVERY_MS = 2000;
const PAGE_SIZE = 50;

interface Typist {
  userId: string;
  name: string;
}

interface ChatState {
  isOpen: boolean;
  messages: ChatMessage[];
  unread: number;
  typists: Typist[];
  isConnected: boolean;
  isRemoved: boolean;
  hasOlder: boolean;
  setOpen: (isOpen: boolean) => void;
  send: (body: string) => Promise<string | undefined>;
  notifyTyping: () => void;
  loadOlder: () => Promise<void>;
}

const ChatContext = createContext<ChatState | null>(null);

export function ChatProvider({
  projectId,
  children,
}: {
  projectId: string;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const base = `/projects/${projectId}/chat`;
  const history = useSWR(`${base}/messages`, api.get<ChatMessage[]>, {
    revalidateOnFocus: false,
  });
  const unread = useSWR(`${base}/unread`, api.get<{ count: number }>, {
    revalidateOnFocus: false,
  });
  const [older, setOlder] = useState<ChatMessage[]>([]);
  const { panel, setPanel } = useWorkspace();
  const isOpen = panel === "chat";
  const [typists, setTypists] = useState<Typist[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const [isExhausted, setIsExhausted] = useState(false);
  const socketRef = useRef<Socket>(null);
  const isOpenRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const lastTypingSent = useRef(0);
  const typingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const mutateHistory = history.mutate;
  const mutateUnread = unread.mutate;

  const markRead = useCallback(async () => {
    await api.post(`${base}/read`);
    await mutateUnread({ count: 0 }, { revalidate: false });
  }, [base, mutateUnread]);

  useEffect(() => {
    const timers = typingTimers.current;
    const socket = connectChat();
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      void socket.emitWithAck("join", projectId);
      void mutateHistory();
      void mutateUnread();
    });
    socket.on("disconnect", () => setIsConnected(false));
    socket.on("message", (message: ChatMessage) => {
      void mutateHistory((current) => appendOnce(current ?? [], message), {
        revalidate: false,
      });
      clearTypist(timers, message.authorId, setTypists);
      if (message.authorId === userId) {
        return;
      }
      if (isOpenRef.current) {
        void markRead();
      } else {
        void mutateUnread((current) => ({ count: (current?.count ?? 0) + 1 }), {
          revalidate: false,
        });
      }
    });
    socket.on("typing", (typist: Typist) => {
      setTypists((current) => [
        ...current.filter(({ userId: id }) => id !== typist.userId),
        typist,
      ]);
      clearTimeout(timers.get(typist.userId));
      timers.set(
        typist.userId,
        setTimeout(
          () => clearTypist(timers, typist.userId, setTypists),
          TYPING_SHOWN_MS,
        ),
      );
    });
    socket.on("removed", () => setIsRemoved(true));

    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [markRead, mutateHistory, mutateUnread, projectId, userId]);

  const setOpen = useCallback(
    (next: boolean) => {
      setPanel(next ? "chat" : null);
      if (next) {
        void markRead();
      }
    },
    [markRead, setPanel],
  );

  const send = useCallback(
    async (body: string) => {
      const socket = socketRef.current;
      if (!socket?.connected) {
        return "You are offline. Your message was not sent.";
      }
      const response: { ok: boolean; error?: string } =
        await socket.emitWithAck("send", { projectId, body });
      return response.ok ? undefined : response.error;
    },
    [projectId],
  );

  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSent.current > TYPING_SEND_EVERY_MS) {
      lastTypingSent.current = now;
      socketRef.current?.emit("typing", projectId);
    }
  }, [projectId]);

  const loadOlder = useCallback(async () => {
    const oldest = [...older, ...(history.data ?? [])][0];
    if (!oldest) {
      return;
    }
    const page = await api.get<ChatMessage[]>(
      `${base}/messages?limit=${PAGE_SIZE}&before=${encodeURIComponent(oldest.createdAt)}`,
    );
    setOlder((current) => [...page, ...current]);
    setIsExhausted(page.length < PAGE_SIZE);
  }, [base, history.data, older]);

  const value = useMemo(() => {
    const latest = history.data ?? [];
    return {
      isOpen,
      messages: [...older, ...latest],
      unread: unread.data?.count ?? 0,
      typists: typists.filter(({ userId: id }) => id !== userId),
      isConnected,
      isRemoved,
      hasOlder:
        !isExhausted && (older.length > 0 || latest.length >= PAGE_SIZE),
      setOpen,
      send,
      notifyTyping,
      loadOlder,
    };
  }, [
    isExhausted,
    history.data,
    isConnected,
    isOpen,
    isRemoved,
    loadOlder,
    notifyTyping,
    older,
    send,
    setOpen,
    typists,
    unread.data,
    userId,
  ]);

  return <ChatContext value={value}>{children}</ChatContext>;
}

function appendOnce(messages: ChatMessage[], message: ChatMessage) {
  return messages.some(({ id }) => id === message.id)
    ? messages
    : [...messages, message];
}

function clearTypist(
  timers: Map<string, ReturnType<typeof setTimeout>>,
  userId: string | null,
  setTypists: (update: (current: Typist[]) => Typist[]) => void,
) {
  if (!userId) {
    return;
  }
  clearTimeout(timers.get(userId));
  timers.delete(userId);
  setTypists((current) => current.filter(({ userId: id }) => id !== userId));
}

export function useChat() {
  const state = use(ChatContext);
  if (!state) {
    throw new Error("useChat needs a ChatProvider");
  }
  return state;
}
