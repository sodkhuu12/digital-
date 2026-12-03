import { NextResponse, type NextRequest } from "next/server";

// Хурдан (optimistic) шалгалт: cookie байхгүй бол /login руу.
// Жинхэнэ эрхийн шалгалт серверт (requireUser / authorize) хийгдэнэ.
export function proxy(req: NextRequest) {
  const hasSession = req.cookies.has("nc_session");
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin") && !hasSession) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
