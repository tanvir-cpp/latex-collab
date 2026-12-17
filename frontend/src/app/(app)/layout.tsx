import { RequireUser } from "@/components/auth/RequireUser";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return <RequireUser>{children}</RequireUser>;
}
