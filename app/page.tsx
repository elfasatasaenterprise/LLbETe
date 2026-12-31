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
};

type VocabularyResponse = {
  success?: boolean;
  vocabulary?: string[];
  words?: string[];
  error?: string;
};

export default function VocabularyPage() {
  const [learningLang, setLearningLang] = useState("eng");
  const [defaultLang, setDefaultLang] = useState("ru");

  const [words, setWords] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [translation, setTranslation] = useState("");
  const [loadingTranslation, setLoadingTranslation] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingWord, setDeletingWord] = useState<string | null>(null);

  const fetchVocabulary = useCallback(async (lang: string) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/users/vocabulary?lang=${encodeURIComponent(lang)}`,
        { cache: "no-store" }
      );

      const data: VocabularyResponse = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Не удалось загрузить словарь");
      }

      const vocabulary = data.vocabulary || data.words || [];
      setWords(Array.isArray(vocabulary) ? vocabulary : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка загрузки"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const learning = localStorage.getItem("user_learning_lang") || "eng";
    const native = localStorage.getItem("user_default_lang") || "ru";

    setLearningLang(learning);
    setDefaultLang(native);

    fetchVocabulary(learning);
  }, [fetchVocabulary]);

  const alphabet = useMemo(() => {
    return Array.from(
      new Set(
        words
          .map((word) => word.trim().charAt(0).toLocaleUpperCase())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [words]);

  const isFiltering = search.trim().length > 0 || activeLetter !== null;

  const visibleWords = useMemo(() => {
    if (!isFiltering) {
      return [];
    }

    const q = search.trim().toLowerCase();

    return [...words]
      .filter((item) => (q ? item.toLowerCase().includes(q) : true))
      .filter((item) =>
        activeLetter
          ? item.trim().charAt(0).toLocaleUpperCase() === activeLetter
          : true
      )
      .sort((a, b) => a.localeCompare(b));
  }, [words, search, activeLetter, isFiltering]);

  function toggleLetter(letter: string) {
    setActiveLetter((current) => (current === letter ? null : letter));
    setSelectedWord(null);
    setTranslation("");
  }

  async function openWord(word: string) {
    if (selectedWord === word) {
      setSelectedWord(null);
      setTranslation("");
      return;
    }

    setSelectedWord(word);
    setTranslation("");
    setLoadingTranslation(true);

    try {
      const from = LOCALE_CODES[learningLang] || learningLang;
      const to = LOCALE_CODES[defaultLang] || defaultLang;

      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          word
        )}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`
      );

      const data = await res.json();

      if (!res.ok || data.responseStatus !== 200) {
        throw new Error("Translation error");
      }

      setTranslation(data.responseData?.translatedText || "");
    } catch {
      setTranslation("");
    } finally {
      setLoadingTranslation(false);
    }
  }

  async function deleteWord(word: string) {
    if (deletingWord !== word) {
      setDeletingWord(word);
      return;
    }

    try {
      const res = await fetch("/api/users/vocabulary", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lang: learningLang,
          word,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Не удалось удалить слово");
      }

      setWords((current) => current.filter((item) => item !== word));

      if (selectedWord === word) {
        setSelectedWord(null);
        setTranslation("");
      }

      setDeletingWord(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка удаления"
      );
      setDeletingWord(null);
    }
  }

  return (
    <main
      className="min-h-screen px-4 py-8 text-white"
      style={{ background: "#080810" }}
      onClick={() => {
        if (deletingWord) setDeletingWord(null);
      }}
    >
      <div
        className="mx-auto max-w-xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search */}
        <div className="relative">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="..."
            className="w-full rounded-2xl border border-white/10 bg-[#11111e] px-5 py-4 pr-12 text-white outline-none transition focus:border-cyan-400/60"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Alphabet */}
        {alphabet.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {alphabet.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => toggleLetter(letter)}
                className={`flex size-9 items-center justify-center rounded-lg border text-sm font-semibold transition ${
                  activeLetter === letter
                    ? "border-cyan-400 bg-cyan-400 text-black"
                    : "border-white/10 bg-[#11111e] text-zinc-400 hover:border-cyan-400/50 hover:text-cyan-300"
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-2xl border border-white/5 bg-[#11111e]"
              />
            ))}
          </div>
        )}

        {/* Words */}
        {!loading && isFiltering && (
          <div className="space-y-3">
            {visibleWords.map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111e]"
              >
                <div className="flex items-center gap-2 p-4">
                  <button
                    type="button"
                    onClick={() => openWord(item)}
                    className="min-w-0 flex-1 text-left font-medium transition hover:text-cyan-300"
                  >
                    {item}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteWord(item)}
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition ${
                      deletingWord === item
                        ? "bg-red-500/20 text-red-400"
                        : "bg-white/5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                    }`}
                    aria-label="Удалить слово"
                  >
                    ✕
                  </button>
                </div>

                {selectedWord === item && (
                  <div className="border-t border-white/10 p-4">
                    <p className="text-lg font-semibold text-cyan-300">
                      {item}
                    </p>

                    <p className="mt-3 text-purple-300">
                      {loadingTranslation ? "..." : translation || "—"}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}