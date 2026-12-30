import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function POST() {
  try {
    // Создаём таблицу, если её ещё нет
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_name VARCHAR(255),
        user_email VARCHAR(255) UNIQUE NOT NULL,
        user_select_langs TEXT[] NOT NULL DEFAULT '{}'
      )
    `;

    // Добавляем столбец, если таблица уже существовала без него
    await sql`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS user_select_langs TEXT[] NOT NULL DEFAULT '{}'
    `;

    return NextResponse.json({
      success: true,
      message: "Users table is ready",
    });
  } catch (error) {
    console.error("Database setup error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to prepare users table",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return POST();
}