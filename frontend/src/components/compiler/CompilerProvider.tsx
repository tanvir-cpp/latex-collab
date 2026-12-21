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
import { api, errorMessage } from "@/lib/api";
import {
  CompileError,
  LatexCompiler,
  type CompileResult,
} from "@/lib/latex/compiler";
import type { CompileBundle } from "@/types";

type CompilerActivity =
  | { kind: "idle" }
  | { kind: "compiling" }
  | { kind: "downloading"; percent: number };

interface CompilerState {
  activity: CompilerActivity;
  result: CompileResult | undefined;
  pdf: Uint8Array<ArrayBuffer> | null;
  failure: string | undefined;
  compile: () => Promise<void>;
}

const CompilerContext = createContext<CompilerState | null>(null);

interface CompilerProviderProps {
  bundlePath: string;
  children: ReactNode;
}

export function CompilerProvider({
  bundlePath,
  children,
}: CompilerProviderProps) {
  const compilerRef = useRef<LatexCompiler>(null);
  const isBusyRef = useRef(false);
  const [activity, setActivity] = useState<CompilerActivity>({ kind: "idle" });
  const [result, setResult] = useState<CompileResult>();
  const [pdf, setPdf] = useState<Uint8Array<ArrayBuffer> | null>(null);
  const [failure, setFailure] = useState<string>();

  useEffect(() => () => compilerRef.current?.stop(), []);

  const compile = useCallback(async () => {
    if (isBusyRef.current) {
      return;
    }
    isBusyRef.current = true;
    setActivity({ kind: "compiling" });
    setFailure(undefined);
    compilerRef.current ??= new LatexCompiler();
    try {
      const bundle = await api.get<CompileBundle>(bundlePath);
      const next = await compilerRef.current.compile(bundle, (percent) =>
        setActivity(
          percent < 100
            ? { kind: "downloading", percent }
            : { kind: "compiling" },
        ),
      );
      setResult(next);
      if (next.pdf) {
        setPdf(next.pdf);
      }
    } catch (error) {
      setResult(undefined);
      setFailure(
        error instanceof CompileError ? error.message : errorMessage(error),
      );
    } finally {
      isBusyRef.current = false;
      setActivity({ kind: "idle" });
    }
  }, [bundlePath]);

  const value = useMemo(
    () => ({ activity, result, pdf, failure, compile }),
    [activity, result, pdf, failure, compile],
  );

  return <CompilerContext value={value}>{children}</CompilerContext>;
}

export function useCompiler() {
  const state = use(CompilerContext);
  if (!state) {
    throw new Error("useCompiler needs a CompilerProvider");
  }
  return state;
}
