import { PrismaAdapter } from "@auth/prisma-adapter";
import { NextAuthOptions } from "next-auth";
import EmailProvider from "next-auth/providers/email";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./db";
import { Resend } from 'resend';

console.log("Auth options loading with Resend configuration...");

// Initialize Resend client
const resendApiKey = process.env.RESEND_TOKEN || process.env.RESEND_API_KEY;
console.log("Resend API key exists:", !!resendApiKey);
const resend = new Resend(resendApiKey);

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    // Hardcoded credentials provider for test user
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        // Check if credentials match the hardcoded test user
        if (credentials?.username === "test" && credentials?.password === "test") {
          // Return a mock user
          const testUser = {
            id: "test-user-id",
            name: "Test User",
            email: "test@example.com"
          };
          console.log("Test user logged in successfully");
          return testUser;
        }
        
        console.log("Invalid credentials for test user");
        return null;
      }
    }),
    EmailProvider({
      from: process.env.RESEND_FROM || "onboarding@resend.dev",
      sendVerificationRequest: async ({ identifier, url, provider }) => {
        console.log("Sending verification email via Resend to:", identifier);
        
        try {
          const { data, error } = await resend.emails.send({
            from: provider.from || process.env.RESEND_FROM || "onboarding@resend.dev",
            to: identifier,
            subject: "Sign in to Zopio",
            html: `
              <div>
                <h2>Sign in to Zopio</h2>
                <p>Click the link below to sign in to your account.</p>
                <p><a href="${url}">Sign in to Zopio</a></p>
                <p>This link will expire in 24 hours.</p>
                <p>If you did not request this email, you can safely ignore it.</p>
              </div>
            `,
          });
          
          if (error) {
            console.error("Resend API error:", error);
            throw new Error(`Error sending verification email: ${error.message}`);
          }
          
          console.log('Verification email sent successfully!', data);
        } catch (error) {
          console.error('Error sending verification email:', error);
          throw new Error(`Error sending verification email: ${error}`);
        }
      },
    }),
    // Phase 2: Add TikTok and Meta OAuth providers here
  ],
  callbacks: {
    async session({ token, session }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.name = token.name;
        session.user.email = token.email;
        session.user.image = token.picture;
      }

      return session;
    },
    async jwt({ token, user }) {
      const dbUser = await prisma.user.findFirst({
        where: {
          email: token.email as string,
        },
      });

      if (!dbUser) {
        if (user) {
          token.id = user.id;
        }
        return token;
      }

      return {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        picture: dbUser.image,
      };
    },
  },
};

// Helper function to get the server session
export const getServerSession = async () => {
  const session = await import("next-auth").then((mod) => 
    mod.getServerSession(authOptions)
  );
  return session;
};

// Types
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image?: string;
    };
  }
}
