"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { api, errorMessage } from "@/lib/api";
import { safeNextPath } from "@/lib/navigation";
import type { User } from "@/types";
import { useAuth } from "./AuthProvider";

const copy = {
  login: {
    title: "Log in",
    submit: "Log in",
    question: "New here?",
    link: "Create an account",
    href: "/register",
  },
  register: {
    title: "Create an account",
    submit: "Create account",
    question: "Already have an account?",
    link: "Log in",
    href: "/login",
  },
};

export function AuthForm({ mode }: { mode: keyof typeof copy }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const text = copy[mode];
  const query = searchParams.toString();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setIsSubmitting(true);
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      await setUser(await api.post<User>(`/auth/${mode}`, values));
      router.replace(safeNextPath(searchParams.get("next")));
    } catch (failure) {
      setError(errorMessage(failure));
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">{text.title}</h1>
      {mode === "register" && (
        <TextField label="Name" name="name" autoComplete="name" required />
      )}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        minLength={mode === "register" ? 8 : undefined}
        hint={mode === "register" ? "At least 8 characters" : undefined}
        required
      />
      {error && <Notice>{error}</Notice>}
      <Button type="submit" disabled={isSubmitting}>
        {text.submit}
      </Button>
      <p className="text-sm text-muted">
        {text.question}{" "}
        <Link
          href={query ? `${text.href}?${query}` : text.href}
          className="font-medium text-accent underline"
        >
          {text.link}
        </Link>
      </p>
    </form>
  );
}
