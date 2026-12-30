
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { sql } from "@/lib/db";

const ALLOWED_LANGUAGES = [
  "eng", "zh", "hi", "es", "ar",
  "fr", "bn", "pt", "ru", "ur",
  "de", "ja", "uz", "kzh", "tr",
];

async function getUserEmail() {
  const session = await auth();
  return session?.user?.email ?? null;
}

function isAllowedLanguage(value: unknown): value is string {
  return (
    typeof value === "string" &&
    ALLOWED_LANGUAGES.includes(value)
  );
}

// GET — получить изучаемые языки
export async function GET() {
  try {
    const email = await getUserEmail();

    if (!email) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const users = await sql`
      SELECT user_select_langs
      FROM users
      WHERE user_email = ${email}
      LIMIT 1
    `;

    if (users.length === 0) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      user_select_langs: users[0].user_select_langs ?? [],
    });
  } catch (error) {
    console.error("GET languages error:", error);

    return NextResponse.json(
      { message: "Could not load languages" },
      { status: 500 }
    );
  }
}

// POST — добавить язык
export async function POST(request: Request) {
  try {
    const email = await getUserEmail();

    if (!email) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const language = body.user_select_langs;

    if (!isAllowedLanguage(language)) {
      return NextResponse.json(
        { message: "Invalid language" },
        { status: 400 }
      );
    }

    const updated = await sql`
      UPDATE users
      SET user_select_langs = array_append(
        COALESCE(user_select_langs, ARRAY[]::TEXT[]),
        ${language}
      )
      WHERE user_email = ${email}
        AND NOT (
          ${language} = ANY(
            COALESCE(user_select_langs, ARRAY[]::TEXT[])
          )
        )
        AND cardinality(
          COALESCE(user_select_langs, ARRAY[]::TEXT[])
        ) < 3
      RETURNING user_select_langs
    `;

    if (updated.length > 0) {
      return NextResponse.json({
        message: "Language added",
        user_select_langs: updated[0].user_select_langs ?? [],
      });
    }

    const users = await sql`
      SELECT user_select_langs
      FROM users
      WHERE user_email = ${email}
      LIMIT 1
    `;

    if (users.length === 0) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    const current: string[] =
      users[0].user_select_langs ?? [];

    if (current.includes(language)) {
      return NextResponse.json(
        { message: "Language already selected" },
        { status: 409 }
      );
    }

    if (current.length >= 3) {
      return NextResponse.json(
        { message: "Maximum 3 languages allowed" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Could not add language" },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST languages error:", error);

    return NextResponse.json(
      { message: "Could not save language" },
      { status: 500 }
    );
  }
}

// DELETE — удалить язык
export async function DELETE(request: Request) {
  try {
    const email = await getUserEmail();

    if (!email) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const language = body.user_select_langs;

    if (!isAllowedLanguage(language)) {
      return NextResponse.json(
        { message: "Invalid language" },
        { status: 400 }
      );
    }

    const updated = await sql`
      UPDATE users
      SET user_select_langs = array_remove(
        COALESCE(user_select_langs, ARRAY[]::TEXT[]),
        ${language}
      )
      WHERE user_email = ${email}
      RETURNING user_select_langs
    `;

    if (updated.length === 0) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Language removed",
      user_select_langs: updated[0].user_select_langs ?? [],
    });
  } catch (error) {
    console.error("DELETE languages error:", error);

    return NextResponse.json(
      { message: "Could not remove language" },
      { status: 500 }
    );
  }
}

// PATCH — заменить один изучаемый язык другим
export async function PATCH(request: Request) {
  try {
    const email = await getUserEmail();

    if (!email) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const oldLanguage = body.old_language;
    const newLanguage = body.new_language;

    if (
      !isAllowedLanguage(oldLanguage) ||
      !isAllowedLanguage(newLanguage) ||
      oldLanguage === newLanguage
    ) {
      return NextResponse.json(
        { message: "Invalid languages" },
        { status: 400 }
      );
    }

    const updated = await sql`
      UPDATE users
      SET user_select_langs = array_append(
        array_remove(
          COALESCE(user_select_langs, ARRAY[]::TEXT[]),
          ${oldLanguage}
        ),
        ${newLanguage}
      )
      WHERE user_email = ${email}
        AND ${oldLanguage} = ANY(
          COALESCE(user_select_langs, ARRAY[]::TEXT[])
        )
        AND NOT (
          ${newLanguage} = ANY(
            COALESCE(user_select_langs, ARRAY[]::TEXT[])
          )
        )
      RETURNING user_select_langs
    `;

    if (updated.length > 0) {
      return NextResponse.json({
        message: "Language replaced",
        user_select_langs: updated[0].user_select_langs ?? [],
      });
    }

    return NextResponse.json(
      { message: "Could not replace language" },
      { status: 409 }
    );
  } catch (error) {
    console.error("PATCH languages error:", error);

    return NextResponse.json(
      { message: "Could not replace language" },
      { status: 500 }
    );
  }
}
