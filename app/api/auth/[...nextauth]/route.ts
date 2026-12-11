import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { authRateLimit } from "@/lib/middleware/rateLimit";
import { NextRequest, NextResponse } from "next/server";

interface AuthUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const nextAuthHandlers = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password required");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });

        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        if (!isValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        } as AuthUser;
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as AuthUser).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as unknown as SessionUser).role = token.role as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});

// Wrap handlers with rate limiting for POST (sign in)
async function rateLimitedPOST(request: NextRequest) {
  const rateLimitResponse = authRateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;
  return nextAuthHandlers.handlers.POST(request);
}

// GET requests (sign out, session check) don't need rate limiting
export const GET = nextAuthHandlers.handlers.GET;
export const POST = rateLimitedPOST;

// Re-export auth for use in server components
export const auth = nextAuthHandlers.auth;
export const handlers = nextAuthHandlers.handlers;
export const signIn = nextAuthHandlers.signIn;
export const signOut = nextAuthHandlers.signOut;