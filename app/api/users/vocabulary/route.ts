import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { sql } from "@/lib/db";

const ALLOWED_LANGUAGES = [
  "eng", "zh", "hi", "es", "ar",
  "fr", "bn", "pt", "ru", "ur",
  "de", "ja", "uz", "kzh", "tr",
];

function isAllowedLanguage(value: unknown): value is string {
  return typeof value === "string" && ALLOWED_LANGUAGES.includes(value);
}

async function getAuthorizedUserWithCleanup() {
  const session = await auth();

  if (!session?.user?.email) {
    return {
      errorResponse: NextResponse.json(
        { error: "Необходимо войти в аккаунт" },
        { status: 401 }
      ),
    };
  }

  const users = await sql`
    SELECT id, user_select_langs
    FROM users
    WHERE user_email = ${session.user.email}
    LIMIT 1
  `;

  if (users.length === 0) {
    return {
      errorResponse: NextResponse.json(
        { error: "Пользователь не найден" },
        { status: 404 }
      ),
    };
  }

  const userId: string = users[0].id;
  const rawSelectedLangs: unknown = users[0].user_select_langs;

  const selectedLangs = Array.isArray(rawSelectedLangs)
    ? rawSelectedLangs
        .map((item) => String(item).trim().toLowerCase())
        .filter(Boolean)
    : [];

  await sql`
    DELETE FROM users_langs
    WHERE user_id = CAST(${userId} AS uuid)
      AND NOT (lang = ANY(CAST(${selectedLangs} AS text[])))
  `;

  return { userId, selectedLangs };
}

export async function GET(request: Request) {
  try {
    const authResult = await getAuthorizedUserWithCleanup();
    if ("errorResponse" in authResult) return authResult.errorResponse;

    const { userId, selectedLangs } = authResult;
    const { searchParams } = new URL(request.url);
    const lang = (searchParams.get("lang") || "").trim().toLowerCase();

    if (!lang || !isAllowedLanguage(lang)) {
      return NextResponse.json(
        { error: "Некорректный код языка" },
        { status: 400 }
      );
    }

    if (!selectedLangs.includes(lang)) {
      return NextResponse.json(
        { error: "Этот язык не выбран в вашем аккаунте", vocabulary: [] },
        { status: 403 }
      );
    }

    const rows = await sql`
      SELECT vocabulary
      FROM users_langs
      WHERE user_id = CAST(${userId} AS uuid)
        AND lang = CAST(${lang} AS varchar)
      LIMIT 1
    `;

    const vocabulary =
      rows.length > 0 && Array.isArray(rows[0].vocabulary)
        ? rows[0].vocabulary
        : [];

    return NextResponse.json({
      success: true,
      lang,
      vocabulary,
    });
  } catch (error) {
    console.error("GET vocabulary error:", error);
    return NextResponse.json(
      { error: "Ошибка сервера при загрузке словаря" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await getAuthorizedUserWithCleanup();
    if ("errorResponse" in authResult) return authResult.errorResponse;

    const { userId, selectedLangs } = authResult;
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("word" in body) ||
      !("lang" in body) ||
      typeof body.word !== "string" ||
      typeof body.lang !== "string"
    ) {
      return NextResponse.json(
        { error: "Некорректные данные" },
        { status: 400 }
      );
    }

    const word = body.word.trim();
    const lang = body.lang.trim().toLowerCase();

    if (!word || !lang || word.length > 200 || !isAllowedLanguage(lang)) {
      return NextResponse.json(
        { error: "Некорректное слово или код языка" },
        { status: 400 }
      );
    }

    if (!selectedLangs.includes(lang)) {
      return NextResponse.json(
        { error: "Этот язык не выбран в вашем аккаунте" },
        { status: 403 }
      );
    }

    const result = await sql`
      WITH existing AS (
        SELECT
          vocabulary @> jsonb_build_array(CAST(${word} AS text)) AS already_added
        FROM users_langs
        WHERE user_id = CAST(${userId} AS uuid)
          AND lang = CAST(${lang} AS varchar)
      ),
      saved AS (
        INSERT INTO users_langs (user_id, lang, vocabulary)
        VALUES (
          CAST(${userId} AS uuid),
          CAST(${lang} AS varchar),
          jsonb_build_array(CAST(${word} AS text))
        )
        ON CONFLICT (user_id, lang)
        DO UPDATE SET vocabulary =
          CASE
            WHEN users_langs.vocabulary @> jsonb_build_array(CAST(${word} AS text))
              THEN users_langs.vocabulary
            ELSE users_langs.vocabulary || jsonb_build_array(CAST(${word} AS text))
          END
        RETURNING vocabulary
      )
      SELECT
        COALESCE(
          (SELECT already_added FROM existing),
          false
        ) AS already_added,
        vocabulary
      FROM saved
    `;

    return NextResponse.json({
      success: true,
      alreadyAdded: result[0].already_added,
      vocabulary: result[0].vocabulary,
    });
  } catch (error) {
    console.error("Vocabulary API error:", error);
    return NextResponse.json(
      { error: "Ошибка сервера при сохранении слова" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const authResult = await getAuthorizedUserWithCleanup();
    if ("errorResponse" in authResult) return authResult.errorResponse;

    const { userId, selectedLangs } = authResult;
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("word" in body) ||
      !("lang" in body) ||
      typeof body.word !== "string" ||
      typeof body.lang !== "string"
    ) {
      return NextResponse.json(
        { error: "Некорректные данные" },
        { status: 400 }
      );
    }

    const word = body.word.trim();
    const lang = body.lang.trim().toLowerCase();

    if (!word || !lang || !isAllowedLanguage(lang)) {
      return NextResponse.json(
        { error: "Некорректное слово или код языка" },
        { status: 400 }
      );
    }

    if (!selectedLangs.includes(lang)) {
      return NextResponse.json(
        { error: "Этот язык не выбран в вашем аккаунте" },
        { status: 403 }
      );
    }

    const updated = await sql`
      UPDATE users_langs
      SET vocabulary = COALESCE(
        (
          SELECT jsonb_agg(elem)
          FROM jsonb_array_elements_text(users_langs.vocabulary) AS elem
          WHERE elem <> CAST(${word} AS text)
        ),
        '[]'::jsonb
      )
      WHERE user_id = CAST(${userId} AS uuid)
        AND lang = CAST(${lang} AS varchar)
      RETURNING vocabulary
    `;

    const vocabulary =
      updated.length > 0 && Array.isArray(updated[0].vocabulary)
        ? updated[0].vocabulary
        : [];

    return NextResponse.json({
      success: true,
      lang,
      vocabulary,
    });
  } catch (error) {
    console.error("DELETE vocabulary error:", error);
    return NextResponse.json(
      { error: "Ошибка сервера при удалении слова" },
      { status: 500 }
    );
  }
}