const HOME = "/projects";

export function safeNextPath(next: string | null) {
  if (!next) {
    return HOME;
  }
  const base = "http://localhost";
  const url = URL.canParse(next, base) ? new URL(next, base) : null;
  return url?.origin === base && next.startsWith("/")
    ? url.pathname + url.search
    : HOME;
}
