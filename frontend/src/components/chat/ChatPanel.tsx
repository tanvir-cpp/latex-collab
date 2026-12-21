"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import useSWR from "swr";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api } from "@/lib/api";
import { formatTime } from "@/lib/format";
import type { ChatMessage, Member } from "@/types";
import { useChat } from "./ChatProvider";
import { MessageBody } from "./MessageBody";

const MAX_LENGTH = 2000;
const NEAR_BOTTOM_PX = 80;

export function ChatPanel() {
  const { project } = useWorkspace();
  const { user } = useAuth();
  const chat = useChat();
  const { data: members } = useSWR(
    `/projects/${project.id}/members`,
    api.get<Member[]>,
  );
  const memberNames = (members ?? []).map((member) => member.name);
  const listRef = useRef<HTMLDivElement>(null);
  const wasNearBottom = useRef(true);
  const lastCount = useRef(0);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const isFirstLoad = lastCount.current === 0;
    const hasNewMessage = chat.messages.length > lastCount.current;
    if (isFirstLoad || (hasNewMessage && wasNearBottom.current)) {
      list.scrollTop = list.scrollHeight;
    }
    lastCount.current = chat.messages.length;
  }, [chat.messages.length]);

  return (
    <section aria-label="Team chat" className="flex h-full flex-col bg-surface">
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-line pl-3 pr-1">
        <h2 className="text-sm font-semibold">Team chat</h2>
        <button
          type="button"
          aria-label="Close chat"
          onClick={() => chat.setOpen(false)}
          className="flex size-7 items-center justify-center rounded text-muted hover:bg-canvas hover:text-ink"
        >
          <CloseIcon />
        </button>
      </header>

      {chat.isRemoved && (
        <div className="p-3">
          <Notice>You are no longer a member of this project.</Notice>
        </div>
      )}

      <div
        ref={listRef}
        onScroll={(event) => {
          const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
          wasNearBottom.current =
            scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM_PX;
        }}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3"
      >
        {chat.hasOlder && (
          <Button
            variant="ghost"
            size="sm"
            className="self-center"
            onClick={() => void chat.loadOlder()}
          >
            Show earlier messages
          </Button>
        )}
        {chat.messages.length === 0 && (
          <p className="my-auto text-center text-sm text-muted">
            No messages yet. Say hello to your team, or ask the assistant with
            @ai.
          </p>
        )}
        {chat.messages.map((message) => (
          <MessageItem
            key={message.id}
            message={message}
            isOwn={message.authorId === user?.id}
            memberNames={memberNames}
          />
        ))}
      </div>

      <div className="h-5 shrink-0 px-3 text-xs text-muted" aria-live="polite">
        {typingText(chat.typists.map(({ name }) => name))}
      </div>
      <MessageForm />
    </section>
  );
}

function typingText(names: string[]) {
  if (names.length === 0) {
    return "";
  }
  if (names.length === 1) {
    return `${names[0]} is typing…`;
  }
  return `${names.length} people are typing…`;
}

interface MessageItemProps {
  message: ChatMessage;
  isOwn: boolean;
  memberNames: string[];
}

function MessageItem({ message, isOwn, memberNames }: MessageItemProps) {
  return (
    <article
      className={`flex max-w-[92%] flex-col gap-0.5 ${isOwn ? "self-end items-end" : "self-start"}`}
    >
      <p className="text-xs text-muted">
        {isOwn ? "You" : message.authorName} · {formatTime(message.createdAt)}
      </p>
      <div
        className={`rounded-lg px-3 py-2 ${
          isOwn
            ? "bg-accent text-white [&_strong]:text-white"
            : message.fromAi
              ? "bg-accent-soft"
              : "bg-canvas"
        }`}
      >
        <MessageBody body={message.body} memberNames={memberNames} />
      </div>
    </article>
  );
}

function MessageForm() {
  const chat = useChat();
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (chat.isOpen) {
      inputRef.current?.focus();
    }
  }, [chat.isOpen]);

  async function submit() {
    const body = text.trim();
    if (!body || isSending) {
      return;
    }
    setIsSending(true);
    setError(undefined);
    const failure = await chat.send(body);
    setIsSending(false);
    if (failure) {
      setError(failure);
    } else {
      setText("");
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 border-t border-line p-3"
    >
      {error && <Notice>{error}</Notice>}
      <label htmlFor="chat-message" className="sr-only">
        Message
      </label>
      <textarea
        id="chat-message"
        ref={inputRef}
        value={text}
        rows={2}
        maxLength={MAX_LENGTH}
        placeholder="Write a message. Use $…$ for math."
        onChange={(event) => {
          setText(event.target.value);
          chat.notifyTyping();
        }}
        onKeyDown={handleKeyDown}
        className="resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">
          {chat.isConnected ? "Enter to send" : "Reconnecting…"}
        </span>
        <Button type="submit" size="sm" disabled={isSending || !text.trim()}>
          Send
        </Button>
      </div>
    </form>
  );
}
