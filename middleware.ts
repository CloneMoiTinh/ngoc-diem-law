import { updateSession } from "@/lib/supabase/middleware";
import { type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // Public paths that don't require auth
  const publicPaths = ["/", "/documents", "/auth/login", "/auth/sign-up", "/auth/sign-up-success"];
  const isPublicPath = publicPaths.some(p => path === p || path.startsWith(p));
  
  // If it's a public path, skip auth middleware
  if (isPublicPath && !path.startsWith("/auth")) {
    return;
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
