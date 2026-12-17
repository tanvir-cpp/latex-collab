"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { errorMessage } from "@/lib/api";
import { useAuth } from "./AuthProvider";

export function RequireUser({ children }: { children: ReactNode }) {
  const { user, error, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isLoggedOut = !isLoading && !error && !user;

  useEffect(() => {
    if (isLoggedOut) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isLoggedOut, pathname, router]);

  if (user) {
    return children;
  }
  if (error) {
    return (
      <div className="mx-auto mt-16 max-w-md">
        <Notice>{errorMessage(error)}</Notice>
      </div>
    );
  }
  return <Loading />;
}
