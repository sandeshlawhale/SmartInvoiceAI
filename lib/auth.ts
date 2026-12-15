import { getServerSession, NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider, { GoogleProfile } from "next-auth/providers/google";
import { connectDB } from "./db";
import User from "@/models/User";
import bcrypt from "bcryptjs";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

/**
 * Finds or creates the user for a Google sign-in.
 * Returns true to allow it, or a URL to redirect to when it is refused.
 */
async function handleGoogleSignIn(profile: GoogleProfile): Promise<boolean | string> {
  if (!profile.email || !profile.email_verified) return false;

  await connectDB();

  if (await User.exists({ googleId: profile.sub })) return true;

  const existingUser = await User.findOne({ email: profile.email });

  if (!existingUser) {
    await User.create({
      name: profile.name || profile.email,
      email: profile.email,
      googleId: profile.sub,
    });
    return true;
  }

  // Registration does not verify emails, so a password account may belong to
  // someone else. Only link it for a person already logged in to that account.
  const session = await getServerSession(authOptions);
  if (existingUser.googleId || session?.user?.id !== existingUser._id.toString()) {
    return "/login?error=OAuthAccountNotLinked";
  }

  existingUser.googleId = profile.sub;
  await existingUser.save();
  return true;
}

export const authOptions: NextAuthOptions = {
  providers: [
    // Only offered once the Google keys are set
    ...(googleClientId && googleClientSecret
      ? [
          GoogleProvider({
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          }),
        ]
      : []),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          console.log("[Auth] Authorize called with email:", credentials?.email);

          if (!credentials?.email || !credentials?.password) {
            console.log("[Auth] Missing credentials");
            return null;
          }

          console.log("[Auth] Connecting to DB...");
          await connectDB();
          console.log("[Auth] DB Connected");

          const user = await User.findOne({ email: credentials.email });

          if (!user) {
            console.log("[Auth] User not found");
            return null;
          }

          if (!user.password) {
            console.log("[Auth] Account has no password");
            return null;
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.password
          );

          if (!isPasswordValid) {
            console.log("[Auth] Invalid password");
            return null;
          }

          console.log("[Auth] Login successful for user:", user.email);
          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
          };
        } catch (error) {
          console.error("[Auth] Error in authorize:", error);
          return null;
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === "google") {
        return handleGoogleSignIn(profile as GoogleProfile);
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (account?.provider === "google") {
        // user.id is Google's id here; the app's data is keyed by our own user id
        await connectDB();
        const dbUser = await User.findOne({ googleId: account.providerAccountId });
        if (!dbUser) throw new Error("No user found for this Google account");
        token.id = dbUser._id.toString();
        token.email = dbUser.email;
        token.name = dbUser.name;
      } else if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

