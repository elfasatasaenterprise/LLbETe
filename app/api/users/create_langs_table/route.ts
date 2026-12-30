
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { sql } from "@/lib/db";



export async function POST() {
  try {
    // Проверяем авторизацию
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Проверяем, существует ли пользователь
    const users = await sql`
      SELECT id
      FROM users
      WHERE user_email = ${session.user.email}
      LIMIT 1
    `;

    if (users.length === 0) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    // Создаём таблицу
    await sql`
      CREATE TABLE IF NOT EXISTS users_langs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

        user_id UUID NOT NULL
          REFERENCES users(id)
          ON DELETE CASCADE,

        lang VARCHAR(10) NOT NULL,

        vocabulary JSONB NOT NULL DEFAULT '[]'::jsonb,

        UNIQUE(user_id, lang),

        CHECK (jsonb_typeof(vocabulary) = 'array')
      )
    `;

    return NextResponse.json(
      {
        success: true,
        message: "users_langs table created successfully"
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Create users_langs table error:", error);

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
export async function GET() {
  return POST();
}