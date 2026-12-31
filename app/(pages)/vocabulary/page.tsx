
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

const LOCALE_CODES: Record<string, string> = {
  eng: "en",
  ru: "ru",
  uz: "uz",
  tr: "tr",
  de: "de",
  fr: "fr",
  es: "es",
  pt: "pt",
  zh: "zh",
  ja: "ja",
  ar: "ar",
  hi: "hi",
  kzh: "kk",
  bn: "bn",
  ur: "ur",
};

type MyMemoryResponse = {
  responseStatus: number;
  responseDetails?: string;
  responseData?: {
    translatedText?: string;
  };
};

async function translateText(
  text: string,
  fromLang: string,
  toLang: string,
  signal?: AbortSignal
): Promise<string> {
  const response = await fetch(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${encodeURIComponent(fromLang)}|${encodeURIComponent(toLang)}`,
    { signal }
  );

  const data: MyMemoryResponse = await response.json();

  if (!response.ok || data.responseStatus !== 200) {
    throw new Error(data.responseDetails || "Ошибка перевода");
  }

  const translated = data.responseData?.translatedText?.trim();

  if (!translated) {
    throw new Error("Перевод не найден");
  }

  return translated;
}

export default function Page() {
  const [learningLang, setLearningLang] = useState("eng");
  const [defaultLang, setDefaultLang] = useState("");

  const [words, setWords] = useState<string[]>([]);
  const [translations, setTranslations] = useState<Record<string, string>>(
    {}
  );

  const [search, setSearch] = useState("");
  const [translatedSearch, setTranslatedSearch] = useState("");
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [armedWord, setArmedWord] = useState<string | null>(null);
  const [deletingWord, setDeletingWord] = useState<string | null>(null);

  const [toast, setToast] = useState("");

  // Загрузка слов из базы данных
  const loadVocabulary = useCallback(async (langCode: string) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/users/vocabulary?lang=${encodeURIComponent(langCode)}`
      );

      const data: { vocabulary?: string[]; error?: string } =
        await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Не удалось загрузить словарь");
      }

      setWords(Array.isArray(data.vocabulary) ? data.vocabulary : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка загрузки словаря"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Получение языков из localStorage
  useEffect(() => {
    const savedLearning =
      localStorage.getItem("user_learning_lang")?.trim().toLowerCase() ||
      "eng";

    const savedDefault =
      localStorage.getItem("user_default_lang")?.trim().toLowerCase() ||
      "";

    setLearningLang(savedLearning);
    setDefaultLang(savedDefault);

    loadVocabulary(savedLearning);
  }, [loadVocabulary]);

  // Уведомление
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2500);

    return () => clearTimeout(timer);
  }, [toast]);

  // Отмена подтверждения удаления при клике вне крестика
  useEffect(() => {
    if (!armedWord) return;

    function handleOutsideClick(event: PointerEvent) {
      const target = event.target;

      if (!(target instanceof Element)) return;

      if (target.closest("[data-delete-word]")) return;

      setArmedWord(null);
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [armedWord]);

  // Автоматический перевод всех слов
  useEffect(() => {
    const fromLang = LOCALE_CODES[learningLang];
    const toLang = LOCALE_CODES[defaultLang];

    if (!words.length || !fromLang || !toLang) {
      setTranslations({});
      return;
    }

    if (fromLang === toLang) {
      setTranslations(
        Object.fromEntries(words.map((word) => [word, word]))
      );
      return;
    }

    const controller = new AbortController();

    setTranslations({});

    async function loadTranslations() {
      const results: Record<string, string> = {};

      await Promise.all(
        words.map(async (word) => {
          try {
            const result = await translateText(
              word,
              fromLang,
              toLang,
              controller.signal
            );

            if (!controller.signal.aborted) {
              results[word] = result;
              setTranslations((prev) => ({
                ...prev,
                [word]: result,
              }));
            }
          } catch {
            // Если перевод не найден, остальные слова продолжают переводиться.
          }
        })
      );
    }

    loadTranslations();

    return () => controller.abort();
  }, [words, learningLang, defaultLang]);

  // Перевод поискового запроса с родного языка на изучаемый
  useEffect(() => {
    const query = search.trim();

    setTranslatedSearch("");

    if (!query) return;

    const fromLang = LOCALE_CODES[defaultLang];
    const toLang = LOCALE_CODES[learningLang];

    if (!fromLang || !toLang || fromLang === toLang) return;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const result = await translateText(
          query,
          fromLang,
          toLang,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setTranslatedSearch(result);
        }
      } catch {
        // Обычный поиск продолжает работать.
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, defaultLang, learningLang]);

  // Удаление слова
  async function deleteWord(targetWord: string) {
    if (deletingWord) return;

    setDeletingWord(targetWord);
    setError("");
    setArmedWord(null);

    try {
      const res = await fetch("/api/users/vocabulary", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lang: learningLang,
          word: targetWord,
        }),
      });

      const data: { vocabulary?: string[]; error?: string } =
        await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Не удалось удалить слово");
      }

      setWords((prev) =>
        Array.isArray(data.vocabulary)
          ? data.vocabulary
          : prev.filter((word) => word !== targetWord)
      );

      setTranslations((prev) => {
        const updated = { ...prev };
        delete updated[targetWord];
        return updated;
      });

      setToast(targetWord);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка удаления"
      );
    } finally {
      setDeletingWord(null);
    }
  }

  // Буквы, которые есть в словаре
  const alphabet = useMemo(() => {
    const locale = LOCALE_CODES[learningLang] || undefined;

    return Array.from(
      new Set(
        words.map((word) => word.trim().charAt(0).toLocaleUpperCase())
      )
    )
      .filter(Boolean)
      .sort((a, b) =>
        a.localeCompare(b, locale, { sensitivity: "base" })
      );
  }, [words, learningLang]);

  // Поиск на родном и изучаемом языках + фильтр по букве
  const filteredWords = useMemo(() => {
    const locale = LOCALE_CODES[learningLang] || undefined;

    const query = search.trim().toLocaleLowerCase();
    const translatedQuery = translatedSearch.trim().toLocaleLowerCase();

    return [...words]
      .filter((word) => {
        const normalizedWord = word.trim().toLocaleLowerCase();

        if (!query) return true;

        const matchesOriginal = normalizedWord.includes(query);

        const matchesTranslation =
          translatedQuery.length > 0 &&
          (normalizedWord.includes(translatedQuery) ||
            translatedQuery.includes(normalizedWord));

        return matchesOriginal || matchesTranslation;
      })
      .filter((word) => {
        if (!activeLetter) return true;

        return (
          word.trim().charAt(0).toLocaleUpperCase() === activeLetter
        );
      })
      .sort((a, b) =>
        a.localeCompare(b, locale, { sensitivity: "base" })
      );
  }, [words, search, translatedSearch, activeLetter, learningLang]);

  // Выбор буквы
  function toggleLetter(letter: string) {
    setActiveLetter((current) =>
      current === letter ? null : letter
    );

    setArmedWord(null);
  }

  return (
    <main className="min-h-screen bg-[#080810] px-4 py-6 pb-28 text-white">
      <div className="mx-auto max-w-xl space-y-5">

        {/* HEADER */}
        <header className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#11111e] p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/10 via-purple-500/10 to-orange-400/10">
              <svg
                className="size-6 text-cyan-300"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v19H7.5A2.5 2.5 0 0 1 5 18.5z" />
                <path d="M5 17.5h15" />
                <path d="m9.5 13 2.5-6 2.5 6M10.4 11.2h3.2" />
              </svg>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-xs font-bold text-cyan-300">
              {learningLang.toUpperCase()}
            </span>
          </div>
        </header>

        {/* SEARCH */}
        <div className="relative">
          <svg
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-zinc-500"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>

          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setArmedWord(null);
            }}
            placeholder="..."
            className="w-full rounded-2xl border border-white/10 bg-[#11111e] py-3.5 pl-11 pr-11 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/10"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* ALPHABET FILTER */}
        {alphabet.length > 0 && (
          <nav
            aria-label="Alphabet"
            className="sticky top-2 z-20 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#11111e]/95 px-3 py-2 backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {alphabet.map((letter) => {
              const isActive = activeLetter === letter;

              return (
                <button
                  key={letter}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => toggleLetter(letter)}
                  className={`size-8 shrink-0 rounded-lg text-xs font-bold transition active:scale-95 ${
                    isActive
                      ? "bg-cyan-400 text-[#080810]"
                      : "bg-white/5 text-cyan-300 hover:bg-cyan-400/15"
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </nav>
        )}

        {/* TOAST */}
        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-orange-400/20 bg-orange-400/10 px-4 py-3 text-sm text-orange-300">
            <span>✓</span>
            {toast}
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-14 animate-pulse rounded-2xl border border-white/10 bg-[#11111e]"
              />
            ))}
          </div>
        ) : filteredWords.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-2xl border border-white/10 bg-[#11111e] px-6 py-12 text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-purple-400/10 text-2xl">
              {search.trim() ? "⌕" : "📖"}
            </div>

            <h2 className="font-semibold text-zinc-200">
              {search.trim() || activeLetter ? "404" : "500"}
            </h2>
          </div>
        ) : (
          /* WORD LIST */
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111e]">
            {filteredWords.map((item) => {
              const isArmed = armedWord === item;
              const isDeleting = deletingWord === item;

              return (
                <div
                  key={item}
                  className="flex items-center gap-3 border-b border-white/[0.06] px-3 py-3 transition hover:bg-white/[0.025]"
                >
                  {/* WORD */}
                  <span className="min-w-0 break-words text-[15px] font-medium text-zinc-200">
                    {item}
                  </span>

                  {/* TRANSLATION */}
                  <span className="min-w-0 break-words text-sm font-medium text-cyan-300">
                    {translations[item] || "..."}
                  </span>

                  {/* SPACE */}
                  <div className="flex-1" />

                  {/* DELETE BUTTON */}
                  <button
                    type="button"
                    data-delete-word
                    disabled={isDeleting}
                    aria-label={
                      isArmed
                        ? `Confirm deletion of ${item}`
                        : `Delete ${item}`
                    }
                    onClick={() => {
                      if (isDeleting) return;

                      if (isArmed) {
                        deleteWord(item);
                      } else {
                        setArmedWord(item);
                      }
                    }}
                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl border transition active:scale-90 disabled:opacity-50 ${
                      isArmed
                        ? "border-red-400/30 bg-red-500/15 text-red-400"
                        : "border-transparent bg-white/5 text-zinc-500 hover:border-red-400/20 hover:bg-red-500/10 hover:text-red-300"
                    }`}
                  >
                    {isDeleting ? (
                      <span className="animate-pulse">…</span>
                    ) : (
                      <span className="text-sm font-semibold">✕</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
