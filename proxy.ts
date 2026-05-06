// src/proxy.ts
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Next.js 16 Unified Proxy Layer
 * Orchestrates Authentication, Authorization (RBAC), and 
 * Identity Header Injection for high-performance downstream API consumption.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Define route groups
  const isAuthPage = pathname.startsWith("/auth/");
  const isPublicAsset = pathname.startsWith("/public") || pathname.startsWith("/fdm.svg") || pathname.includes(".");
  const isApiRoute = pathname.startsWith("/api/");
  const isAdminRoute = ["/manage", "/hr", "/add-New-Employee"].some(path => pathname.startsWith(path));

  // 2. Allow public assets and Auth APIs to pass through early without even checking the token
  if (isPublicAsset || (isApiRoute && pathname.startsWith("/api/auth"))) {
    return NextResponse.next();
  }

  // 3. Retrieve token only for protected routes
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  // 3. Handle Authenticated users on Auth pages (Redirect to dashboard)
  if (token && isAuthPage) {
    return NextResponse.redirect(new URL("/attendance", req.url));
  }

  // 4. Handle Unauthenticated users on Protected pages
  if (!token && !isAuthPage) {
    const signInUrl = new URL("/auth/signin", req.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // 5. Handle First-Time User Flow
  if (token?.isFirstTime && pathname !== "/settings/edit" && !isApiRoute) {
    return NextResponse.redirect(new URL("/settings/edit", req.url));
  }

  // 6. Handle RBAC (Role Based Access Control)
  if (token && isAdminRoute) {
    const role = token.role as string;
    if (role !== "ADMIN" && role !== "HR") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
  }

  // 7. Proxy Header Injection & Cookie Sync
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-proxy-active", "true");

  if (token) {
    const userId = (token.sub || token.id || "") as string;
    const username = (token.username as string) || "";
    const role = (token.role as string) || "";

    requestHeaders.set("x-ems-user-id", userId);
    requestHeaders.set("x-ems-user-username", username);
    requestHeaders.set("x-ems-user-role", role);
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Also set a temporary cookie for Pages Router reliability
  if (token) {
    response.cookies.set("ems-proxy-data", JSON.stringify({
      id: token.sub || token.id,
      username: token.username,
      role: token.role
    }), { path: "/", httpOnly: true, sameSite: "lax" });
  }

  // Diagnostic header in response
  response.headers.set("x-proxy-processed", "true");

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api/auth|_next/static|_next/image|favicon.ico).*)",
  ],
};
