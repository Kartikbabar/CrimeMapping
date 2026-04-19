import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import prisma from "@/lib/db";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing credentials");
        }

        const email = credentials.email.toLowerCase();

        // 1. Check Police
        const police = await prisma.police.findUnique({
          where: { email: email }
        });

        if (police) {
          // Direct comparison since we seeded plaintext DB passwords for this beta build
          if (police.password === credentials.password) {
            return {
              id: police.id,
              uid: police.id, // Keep uid for legacy firebase components
              email: police.email,
              name: police.fullName || police.name,
              fullName: police.fullName || police.name,
              role: police.role || "police",
              rank: police.rank,
              district: police.district,
              stationId: police.stationId,
              badgeNumber: police.badgeNumber
            };
          } else {
             throw new Error("Invalid password");
          }
        }

        // 2. Check Citizen
        const citizen = await prisma.citizen.findUnique({
          where: { email: email }
        });

        if (citizen) {
          if (citizen.password === credentials.password) {
            return {
              id: citizen.id,
              uid: citizen.id, // Keep uid for backwards compatibility
              email: citizen.email,
              name: citizen.fullName,
              fullName: citizen.fullName,
              role: citizen.role || "citizen",
              district: citizen.district
            };
          } else {
             throw new Error("Invalid password");
          }
        }

        throw new Error("No account found with this email");
      }
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 Days
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account.provider === "google" || account.provider === "facebook") {
        const email = user.email.toLowerCase();
        
        // Check if user exists as Police or Citizen
        const police = await prisma.police.findUnique({ where: { email } });
        if (police) return true;

        const citizen = await prisma.citizen.findUnique({ where: { email } });
        if (!citizen) {
          // Create a default Citizen record for social login
          await prisma.citizen.create({
            data: {
              id: user.id || Math.random().toString(36).substr(2, 9),
              email: email,
              fullName: user.name || "Social User",
              password: "SOCIAL_LOGIN_NO_PASSWORD", // Placeholder
              district: "Mumbai", // Default
              role: "citizen"
            }
          });
        }
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (user) {
        // If social login, find the user in DB to get their custom data
        if (account?.provider === "google" || account?.provider === "facebook") {
          const email = user.email.toLowerCase();
          const dbUser = (await prisma.police.findUnique({ where: { email } })) || 
                         (await prisma.citizen.findUnique({ where: { email } }));
          
          if (dbUser) {
            token.uid = dbUser.id;
            token.role = dbUser.role || "citizen";
            token.district = dbUser.district;
            token.fullName = dbUser.fullName;
            if (dbUser.role === 'police') {
              token.rank = dbUser.rank;
              token.stationId = dbUser.stationId;
              token.badgeNumber = dbUser.badgeNumber;
            }
          }
        } else {
          token.uid = user.id;
          token.role = user.role;
          token.district = user.district;
          token.rank = user.rank;
          token.stationId = user.stationId;
          token.badgeNumber = user.badgeNumber;
          token.fullName = user.fullName;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.uid = token.uid;
        session.user.role = token.role;
        session.user.district = token.district;
        session.user.rank = token.rank;
        session.user.stationId = token.stationId;
        session.user.badgeNumber = token.badgeNumber;
        session.user.fullName = token.fullName;
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/auth',
  }
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
