
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function POST() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_name VARCHAR(255),
        user_email VARCHAR(255) UNIQUE NOT NULL,
        user_select_langs TEXT[] DEFAULT ARRAY[]::TEXT[]
   
      )
    `;

    return NextResponse.json({
      success: true,
      message: "Users table created successfully",
    });
  } catch (error) {
    console.error("Database setup error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create users table",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

// GET — запуск через браузер
export async function GET() {
  return POST();
}
