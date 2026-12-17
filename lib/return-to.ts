/**
 * Where to go after signing in: the page in ?callbackUrl= (sign-in sends
 * people back to the page they asked for), if it is on this site.
 * Browser only.
 */
export function returnTo(fallback = "/dashboard") {
  const wanted = new URLSearchParams(window.location.search).get("callbackUrl");
  if (!wanted) return fallback;
  try {
    const url = new URL(wanted, window.location.origin);
    if (url.origin !== window.location.origin) return fallback;
    const path = url.pathname + url.search + url.hash;
    return path.startsWith("/login") || path.startsWith("/register") ? fallback : path;
  } catch {
    return fallback;
  }
}

/** A link to another sign-in page that keeps the place to come back to */
export function withReturnTo(page: "/login" | "/register") {
  const path = returnTo("");
  return path ? `${page}?callbackUrl=${encodeURIComponent(path)}` : page;
}
