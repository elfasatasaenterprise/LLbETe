
"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";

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

type GroupedWords = {
  letter: string;
  words: string[];
};

type MyMemoryResponse = {
  responseStatus: number;
  responseDetails?: string;
  responseData?: {
    translatedText?: string;
  };
};

type TranslationState = {
  translation: string;
  example: string;
  exampleTranslation: string;
  loading: boolean;
  error: string;
};

async function translateText(
  text: string,
  fromLang: string,
  toLang: string
): Promise<string> {
  const response = await fetch(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${encodeURIComponent(fromLang)}|${encodeURIComponent(toLang)}`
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
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [armedWord, setArmedWord] = useState<string | null>(null);
  const [deletingWord, setDeletingWord] = useState<string | null>(null);

  const [toast, setToast] = useState("");

  const [translation, setTranslation] = useState<TranslationState>({
    translation: "",
    example: "",
    exampleTranslation: "",
    loading: false,
    error: "",
  });

  // Получение слов из базы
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
      localStorage.getItem("user_default_lang")?.trim().toLowerCase() || "";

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

  // Отмена режима удаления при нажатии вне крестика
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

  // Перевод слова и примера
  useEffect(() => {
    if (!selectedWord) return;

    const fromLang = LOCALE_CODES[learningLang];
    const toLang = LOCALE_CODES[defaultLang];

    if (!fromLang || !toLang) {
      setTranslation({
        translation: "",
        example: "",
        exampleTranslation: "",
        loading: false,
        error: "Не удалось определить выбранные языки",
      });

      return;
    }

    if (fromLang === toLang) {
      setTranslation({
        translation: selectedWord,
        example: `I am learning the word "${selectedWord}".`,
        exampleTranslation: `I am learning the word "${selectedWord}".`,
        loading: false,
        error: "",
      });

      return;
    }

    const controller = new AbortController();

    async function loadTranslation() {
      setTranslation({
        translation: "",
        example: "",
        exampleTranslation: "",
        loading: true,
        error: "",
      });

      try {
        const example = `I am learning the word "${selectedWord}".`;

        const [wordTranslation, exampleTranslation] = await Promise.all([
          translateText(selectedWord!, fromLang, toLang),
          translateText(example, fromLang, toLang),
        ]);

        if (controller.signal.aborted) return;

        setTranslation({
          translation: wordTranslation,
          example,
          exampleTranslation,
          loading: false,
          error: "",
        });
      } catch (err) {
        if (controller.signal.aborted) return;

        setTranslation({
          translation: "",
          example: "",
          exampleTranslation: "",
          loading: false,
          error:
            err instanceof Error ? err.message : "Не удалось перевести",
        });
      }
    }

    loadTranslation();

    return () => controller.abort();
  }, [selectedWord, learningLang, defaultLang]);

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

      if (selectedWord === targetWord) {
        setSelectedWord(null);
      }

      setToast(`Удалено: ${targetWord}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка удаления"
      );
    } finally {
      setDeletingWord(null);
    }
  }

  // Поиск
  const filteredWords = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return words;

    return words.filter((item) =>
      item.toLowerCase().includes(query)
    );
  }, [search, words]);

  // Алфавитная сортировка
  const grouped: GroupedWords[] = useMemo(() => {
    const locale = LOCALE_CODES[learningLang] || undefined;

    const sorted = [...filteredWords].sort((a, b) =>
      a.localeCompare(b, locale, { sensitivity: "base" })
    );

    const map = new Map<string, string[]>();

    for (const item of sorted) {
      const firstChar = item.trim().charAt(0).toUpperCase();
      const letter = firstChar || "#";

      const bucket = map.get(letter) || [];
      bucket.push(item);
      map.set(letter, bucket);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) =>
        a.localeCompare(b, locale, { sensitivity: "base" })
      )
      .map(([letter, list]) => ({
        letter,
        words: list,
      }));
  }, [filteredWords, learningLang]);

  function scrollToLetter(letter: string) {
    document
      .getElementById(`letter-${letter}`)
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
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
              setSelectedWord(null);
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

        {/* ALPHABET */}
        {grouped.length > 0 && (
          <nav
            aria-label="Alphabet"
            className="sticky top-2 z-20 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#11111e]/95 px-3 py-2 backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {grouped.map(({ letter }) => (
              <button
                key={letter}
                type="button"
                onClick={() => {
                  setArmedWord(null);
                  scrollToLetter(letter);
                }}
                className="size-8 shrink-0 rounded-lg bg-white/5 text-xs font-bold text-cyan-300 transition hover:bg-cyan-400/15 active:scale-95"
              >
                {letter}
              </button>
            ))}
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
                className="h-24 animate-pulse rounded-2xl border border-white/10 bg-[#11111e]"
              />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-2xl border border-white/10 bg-[#11111e] px-6 py-12 text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-purple-400/10 text-2xl">
              {search.trim() ? "⌕" : "📖"}
            </div>

            <h2 className="font-semibold text-zinc-200">
              {search.trim()
                ? "404"
                : "500"}
            </h2>

        

        
          </div>
        ) : (
          /* WORD LIST */
          <div className="space-y-6">
            {grouped.map(({ letter, words: sectionWords }) => (
              <section
                key={letter}
                id={`letter-${letter}`}
                className="scroll-mt-16 space-y-2.5"
              >
                {/* LETTER HEADING */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                  <span className="flex size-9 items-center justify-center rounded-xl border border-purple-400  text-sm font-bold text-cyan-300">
  {letter}
</span>

                   
                  </div>

                  <span className="text-xs text-zinc-600">
                    {sectionWords.length}
                  </span>
                </div>

                {/* WORDS */}
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111e]">
                  {sectionWords.map((item) => {
                    const isSelected = selectedWord === item;
                    const isArmed = armedWord === item;
                    const isDeleting = deletingWord === item;

                    return (
                      <Fragment key={item}>
                        <div
                          className={`flex items-center gap-2 border-b border-white/[0.06] px-3 py-2 transition ${
                            isSelected
                              ? "bg-cyan-400/[0.06]"
                              : "hover:bg-white/[0.025]"
                          }`}
                        >
                          {/* WORD BUTTON */}
                          <button
                            type="button"
                            onClick={() => {
                              setArmedWord(null);
                              setSelectedWord(
                                isSelected ? null : item
                              );
                            }}
                            className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left"
                          >
                            <span
                              className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition ${
                                isSelected
                                  ? "bg-cyan-400/15 text-cyan-300"
                                  : "bg-white/5 text-zinc-500"
                              }`}
                            >
                              {isSelected ? "⌄" : "›"}
                            </span>

                            <span
                              className={`break-words text-[15px] font-medium transition ${
                                isSelected
                                  ? "text-cyan-300"
                                  : "text-zinc-200"
                              }`}
                            >
                              {item}
                            </span>
                          </button>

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
                              <span className="text-sm font-semibold">
                                ✕
                              </span>
                            )}
                          </button>
                        </div>

                        {/* WORD DETAIL CARD */}
                        {isSelected && (
                          <div className="border-b border-white/10 bg-gradient-to-br from-cyan-400/[0.06] via-purple-500/[0.04] to-transparent p-4">
                            <div className="mb-3 flex items-center justify-between">
                            

                            </div>

                            <h3 className="mb-3 text-xl font-bold text-white">
                              {item}
                            </h3>

                            {translation.loading ? (
                              <div className="space-y-3">
                                <div className="h-5 w-2/3 animate-pulse rounded bg-white/10" />
                                <div className="h-4 w-full animate-pulse rounded bg-white/5" />
                                <div className="h-4 w-4/5 animate-pulse rounded bg-white/5" />
                              </div>
                            ) : translation.error ? (
                              <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300">
                                {translation.error}
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {/* TRANSLATION */}
                                <div>
                                  
                                  <p className="text-base font-semibold text-cyan-300">
                                    {translation.translation}
                                  </p>
                                </div>

                                {/* EXAMPLE */}
                                <div className="rounded-xl border border-purple-400/15 bg-purple-400/[0.05] p-3">
                             

                                  <p className="text-sm leading-relaxed text-zinc-200">
                                    {translation.example}
                                  </p>

                                  <div className="my-3 h-px bg-white/[0.06]" />

                                  <p className="text-sm leading-relaxed text-zinc-400">
                                    {translation.exampleTranslation}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </Fragment>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* DELETE HINT */}
  
      </div>
    </main>
  );
}
