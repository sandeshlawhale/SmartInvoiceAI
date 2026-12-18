import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { isAdmin } from "@/lib/admin-emails";

// NextAuth names the session cookie by whether the site is on https. On Vercel
// it decides that from the request, not NEXTAUTH_URL, so read whichever cookie
// is there: a NEXTAUTH_URL left as http://localhost must not lock people out.
const SECURE_COOKIE = "__Secure-next-auth.session-token";
const PLAIN_COOKIE = "next-auth.session-token";

function sessionCookieName(request: NextRequest) {
  // Large tokens are split into chunks named <cookie>.0, <cookie>.1, ...
  const names = request.cookies.getAll().map((cookie) => cookie.name);
  return names.some((name) => name === SECURE_COOKIE || name.startsWith(`${SECURE_COOKIE}.`))
    ? SECURE_COOKIE
    : PLAIN_COOKIE;
}

export async function middleware(request: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) console.error("[auth] NEXTAUTH_SECRET is not set, so nobody can stay signed in.");

  const token = secret
    ? await getToken({ req: request, secret, cookieName: sessionCookieName(request) }).catch(() => null)
    : null;

  if (!token) {
    const login = new URL("/login", request.url);
    login.searchParams.set("callbackUrl", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }

  // Signed in but not an admin: back to their own dashboard
  if (request.nextUrl.pathname.startsWith("/admin") && !isAdmin(token)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/invoice/:path*",
    "/products/:path*",
    "/customers/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/billing/:path*",
  ],
};
