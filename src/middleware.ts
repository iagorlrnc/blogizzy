import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";

// Middleware (runtime edge, o caminho suportado pelo OpenNext na Cloudflare).
// Barreira rápida para /admin/* e /api/admin/*: sem cookie de sessão nem chega
// à página. A validação real da sessão (no D1) acontece no layout do painel e
// em cada route handler, via requireUser()/requireAdmin().
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/api/admin")) {
    if (!hasSession) {
      return NextResponse.json(
        { error: { code: "unauthorized", message: "Faça login para continuar." } },
        { status: 401 },
      );
    }
    return NextResponse.next();
  }

  if (pathname === "/admin/login") return NextResponse.next();

  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
