import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Edge-compatible middleware — no Prisma imports
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/admin/:path*", "/evaluator/:path*", "/auth/:path*"],
};
