import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Admin routes — only admins
    if (pathname.startsWith("/admin") && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

// NOTE: /campaigns and /leaderboard are intentionally NOT matched — they are
// public, indexable marketing pages (session-aware). Only truly private app
// routes are gated here.
export const config = {
  matcher: ["/dashboard/:path*", "/clips/:path*",
            "/wallet/:path*", "/teams/:path*", "/accounts/:path*",
            "/settings/:path*", "/admin/:path*"],
};
