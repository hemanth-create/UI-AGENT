export const LOCAL_ONLY_MODE = "local-only";
export const LOOPBACK_HOST = "127.0.0.1";

export function isLoopbackHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}

export function isLoopbackUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" && isLoopbackHost(url.hostname);
  } catch {
    return false;
  }
}

export function normalizeLoopbackUrl(value: string): string {
  if (!isLoopbackUrl(value)) {
    throw new Error("Agentation local-only mode accepts only HTTP loopback URLs");
  }
  return value.replace(/\/+$/, "");
}

export function isLoopbackOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  return isLoopbackUrl(origin);
}
