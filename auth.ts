
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { sql } from "@/lib/db";

export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
  ],

  events: {
    async signIn({ user, account }) {
      // Только Google авторизация
      if (account?.provider !== "google") return;

      // Проверяем наличие email
      if (!user.email) return;

      // Проверяем, существует ли пользователь
      const existingUser = await sql`
        SELECT id
        FROM users
        WHERE user_email = ${user.email}
        LIMIT 1
      `;

      // Если пользователь уже существует — ничего не делаем
      if (existingUser.length > 0) return;

      // Если пользователя нет — создаём нового
      await sql`
        INSERT INTO users (
          user_name,
          user_email
        )
        VALUES (
          ${user.name ?? null},
          ${user.email}
        )
        ON CONFLICT (user_email) DO NOTHING
      `;
    },
  },

  pages: {
    signIn: "/login",
  },
});
