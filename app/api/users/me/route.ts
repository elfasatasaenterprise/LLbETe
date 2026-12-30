import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    // Проверяем авторизацию
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { message: "Не авторизован" },
        { status: 401 }
      );
    }

    // Получаем пользователя из Neon DB
    const users = await sql`
      SELECT
        id,
        user_name,
        user_email,
        user_select_langs,
   
      FROM users
      WHERE user_email = ${session.user.email}
      LIMIT 1
    `;

    if (users.length === 0) {
      return NextResponse.json(
        { message: "Пользователь не найден" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        user: users[0],
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("GET /api/users/me error:", error);

    return NextResponse.json(
      { message: "Внутренняя ошибка сервера" },
      { status: 500 }
    );
  }
}