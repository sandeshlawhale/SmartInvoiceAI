import { NextResponse } from "next/server";
import { withAuth } from "next-auth/middleware";
import { isAdmin } from "@/lib/admin-emails";

export default withAuth(
  function middleware(request) {
    // Signed in but not an admin: back to their own dashboard
    if (request.nextUrl.pathname.startsWith("/admin") && !isAdmin(request.nextauth.token ?? {})) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  },
  {
    pages: {
      signIn: "/login",
    },
    secret: process.env.NEXTAUTH_SECRET,
  }
);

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
