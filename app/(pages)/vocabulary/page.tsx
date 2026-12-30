"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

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

export default function Page() {
  const [learningLang, setLearningLang] = useState("eng");
  const [words, setWords] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingWord, setDeletingWord] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const loadVocabulary = useCallback(async (langCode: string) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/users/vocabulary?lang=${encodeURIComponent(langCode)}`
      );
      const data: { vocabulary?: string[]; error?: string } = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Не удалось загрузить словарь");
      }

      setWords(Array.isArray(data.vocabulary) ? data.vocabulary : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedLearning =
      localStorage.getItem("user_learning_lang")?.trim().toLowerCase() || "eng";

    setLearningLang(savedLearning);
    loadVocabulary(savedLearning);
  }, [loadVocabulary]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function deleteWord(targetWord: string) {
    if (deletingWord) return;

    setDeletingWord(targetWord);
    setError("");

    try {
      const res = await fetch("/api/users/vocabulary", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: learningLang,
          word: targetWord,
        }),
      });

      const data: { vocabulary?: string[]; error?: string } = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Не удалось удалить слово");
      }

      setWords(
        Array.isArray(data.vocabulary)
          ? data.vocabulary
          : words.filter((w) => w !== targetWord)
      );
      setToast(`Удалено: ${targetWord}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления");
    } finally {
      setDeletingWord(null);
    }
  }

  const filteredWords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return words;
    return words.filter((item) => item.toLowerCase().includes(query));
  }, [search, words]);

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
      .sort(([a], [b]) => a.localeCompare(b, locale, { sensitivity: "base" }))
      .map(([letter, list]) => ({ letter, words: list }));
  }, [filteredWords, learningLang]);

  function scrollToLetter(letter: string) {
    const el = document.getElementById(`letter-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <main className="min-h-screen bg-[#080810] text-white px-4 py-6 pb-24">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Шапка */}
        <header className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#11111e] p-4">
          <div className="flex items-center gap-3">
            <svg className="w-8 h-8 shrink-0" viewBox="0 0 24 24" fill="none">
              <defs>
                <linearGradient
                  id="vocabCyanPurpleOrange"
                  x1="2"
                  y1="2"
                  x2="22"
                  y2="22"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="55%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#fb923c" />
                </linearGradient>
              </defs>
              <path
                d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H7.5A2.5 2.5 0 0 1 5 18.5v-14Z"
                stroke="url(#vocabCyanPurpleOrange)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M5 17.5h15"
                stroke="url(#vocabCyanPurpleOrange)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="m9.5 13 2.5-6 2.5 6"
                stroke="url(#vocabCyanPurpleOrange)"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M10.4 11.2h3.2"
                stroke="url(#vocabCyanPurpleOrange)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>

       
          </div>

          <div className="flex items-center gap-2">
            {!loading && (
              <span className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1 text-xs font-medium text-zinc-300">
                {search.trim()
                  ? `${filteredWords.length}/${words.length}`
                  : words.length}
              </span>
            )}

            <span className="rounded-xl bg-cyan-400/10 border border-cyan-400/20 px-3 py-1 text-xs font-semibold text-cyan-300">
              {learningLang.toUpperCase()}
            </span>
          </div>
        </header>

        {/* Поиск по словам */}
        <div className="relative">
          <svg
            className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="..."
            className="w-full rounded-2xl border border-white/10 bg-[#11111e] pl-11 pr-11 py-3.5 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/10 transition"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Очистить поиск"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 flex size-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition"
            >
              ✕
            </button>
          )}
        </div>

        {/* Быстрая алфавитная навигация */}
        {grouped.length > 0 && (
          <nav
            aria-label="Алфавит"
           className="sticky top-2 z-10 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#11111e]/95 backdrop-blur px-3 py-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {grouped.map(({ letter }) => (
              <button
                key={letter}
                type="button"
                onClick={() => scrollToLetter(letter)}
                className="size-8 shrink-0 rounded-lg bg-white/5 text-xs font-bold text-cyan-300 hover:bg-gradient-to-br hover:from-cyan-400/20 hover:to-purple-500/20 active:scale-95 transition"
              >
                {letter}
              </button>
            ))}
          </nav>
        )}

        {/* Уведомление об удалении */}
        {toast && (
          <div className="rounded-xl border border-orange-400/30 bg-orange-500/10 px-4 py-2.5 text-xs font-medium text-orange-300">
            {toast}
          </div>
        )}

        {/* Ошибка */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Состояния списка */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 rounded-2xl border border-white/10 bg-[#11111e] animate-pulse"
              />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#11111e] p-8 text-center space-y-2">
            <p className="text-sm font-medium text-zinc-300">
              {search.trim() ? "404" : "500"}
            </p>
            {search.trim() && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-xl bg-white/5 px-3.5 py-2 text-xs text-cyan-300 hover:bg-white/10 transition"
              >
                ----
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {grouped.map(({ letter, words: sectionWords }) => (
              <section
                key={letter}
                id={`letter-${letter}`}
                className="scroll-mt-16 space-y-2"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 via-purple-500/20 to-orange-400/20 border border-white/10 text-sm font-bold text-cyan-300">
                    {letter}
                  </span>
                  <span className="text-xs text-zinc-600">
                    {sectionWords.length}
                  </span>
                </div>

                <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#11111e]">
                  {sectionWords.map((item) => {
                    const isDeleting = deletingWord === item;

                    return (
                      <button
                        key={item}
                        type="button"
                        disabled={isDeleting}
                        onClick={() => deleteWord(item)}
                        className="group w-full flex items-center justify-between gap-3 px-4 py-4 text-left hover:bg-red-500/10 active:bg-red-500/20 transition disabled:opacity-50"
                      >
                        <span className="text-base font-medium text-zinc-100 group-hover:text-white break-words">
                          {isDeleting ? "Удаление..." : item}
                        </span>

                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xs text-zinc-500 group-hover:bg-red-500/20 group-hover:text-red-300 transition">
                          {isDeleting ? "…" : "✕"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}