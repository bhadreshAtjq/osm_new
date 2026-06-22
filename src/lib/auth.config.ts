import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";

// Edge-compatible auth config (no Prisma imports)
// The authorize callback does the actual DB check only at sign-in time,
// so we keep it minimal here and do the full check in auth.ts
export const authConfig: NextAuthConfig = {
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      // This is a placeholder — the real authorize is in auth.ts
      authorize: () => null,
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role as string;
      }
      return session;
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const role = (auth?.user as any)?.role;
      const pathname = nextUrl.pathname;

      // Public routes
      if (pathname.startsWith("/auth")) {
        if (isLoggedIn) {
          const redirectTo = role === "admin" ? "/admin/papers" : "/evaluator/queue";
          return Response.redirect(new URL(redirectTo, nextUrl));
        }
        return true;
      }

      // Protected routes
      if (!isLoggedIn) {
        return Response.redirect(new URL("/auth/login", nextUrl));
      }

      // Role-based access
      if (pathname.startsWith("/admin") && role !== "admin") {
        return Response.redirect(new URL("/evaluator/queue", nextUrl));
      }

      if (pathname.startsWith("/evaluator") && role !== "evaluator") {
        return Response.redirect(new URL("/admin/papers", nextUrl));
      }

      return true;
    },
  },
  pages: {
    signIn: "/auth/login",
  },
  session: {
    strategy: "jwt",
  },
};
