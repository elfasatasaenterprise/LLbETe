
"use client";

import { useEffect, useState } from "react";

const LANGUAGE_CODES: Record<string, string> = {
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

const SPEECH_CODES: Record<string, string> = {
  en: "en-US",
  ru: "ru-RU",
  uz: "uz-UZ",
  tr: "tr-TR",
  de: "de-DE",
  fr: "fr-FR",
  es: "es-ES",
  pt: "pt-PT",
  zh: "zh-CN",
  ja: "ja-JP",
  ar: "ar-SA",
  hi: "hi-IN",
  kk: "kk-KZ",
};

type Example = {
  original: string;
  translated: string;
};

type MyMemoryMatch = {
  segment?: string;
  translation?: string;
};

type MyMemoryResponse = {
  responseStatus: number;
  responseDetails?: string;
  responseData: {
    translatedText: string;
  };
  matches?: MyMemoryMatch[];
};

export default function Page() {
  const [fromLang, setFromLang] = useState("");
  const [toLang, setToLang] = useState("");
  const [fromLangCode, setFromLangCode] = useState("");
  const [toLangCode, setToLangCode] = useState("");

  const [word, setWord] = useState("");
  const [translation, setTranslation] = useState("");
  const [examples, setExamples] = useState<Example[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    const native = localStorage.getItem("user_default_lang") || "ru";
    const learning = localStorage.getItem("user_learning_lang") || "tr";

    setFromLangCode(native);
    setToLangCode(learning);
    setFromLang(LANGUAGE_CODES[native] || native);
    setToLang(LANGUAGE_CODES[learning] || learning);
  }, []);

  async function translateWord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!word.trim() || !fromLang || !toLang || loading) return;

    setLoading(true);
    setError("");
    setTranslation("");
    setExamples([]);
    setSaved(false);
    setSaveMessage("");

    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          word.trim()
        )}&langpair=${fromLang}|${toLang}`
      );

      const data: MyMemoryResponse = await res.json();

      if (!res.ok || data.responseStatus !== 200) {
        throw new Error(data.responseDetails || "Ошибка перевода");
      }

      setTranslation(data.responseData.translatedText);

      const matches = data.matches || [];

      const formattedExamples = matches
        .filter(
          (item): item is Required<MyMemoryMatch> =>
            Boolean(item.segment?.trim() && item.translation?.trim())
        )
        .slice(0, 5)
        .map((item) => ({
          original: item.segment,
          translated: item.translation,
        }));

      setExamples(formattedExamples);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка перевода"
      );
    } finally {
      setLoading(false);
    }
  }

  async function addToVocabulary() {
    if (!translation || !toLangCode || saving || saved) return;

    setSaving(true);
    setSaveMessage("");

    try {
      const res = await fetch("/api/users/vocabulary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          word: translation.trim(),
          lang: toLangCode,
        }),
      });

      const data: {
        success?: boolean;
        alreadyAdded?: boolean;
        error?: string;
      } = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Не удалось сохранить слово");
      }

      setSaved(true);
      setSaveMessage(
        data.alreadyAdded
          ? "Это слово уже есть в словаре"
          : "+"
      );
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : "Ошибка сохранения"
      );
    } finally {
      setSaving(false);
    }
  }

  function swapLanguages() {
    setFromLang(toLang);
    setToLang(fromLang);

    setFromLangCode(toLangCode);
    setToLangCode(fromLangCode);

    setTranslation("");
    setExamples([]);
    setError("");
    setSaved(false);
    setSaveMessage("");
  }

  function speak(text: string, lang: string) {
    if (!text || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = SPEECH_CODES[lang] || lang;
    speech.rate = 0.85;

    window.speechSynthesis.speak(speech);
  }

  return (
    <main className="min-h-screen bg-[#080810] text-white px-4 py-10">
      <div className="max-w-xl mx-auto space-y-7">

    
        {/* Languages */}
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#11111e] p-4">

          <div className="flex-1 min-w-0">
            <p className="text-xs text-zinc-500 mb-1">
         
            </p>

            <p className="font-semibold text-cyan-300">
              {fromLang.toUpperCase() || "..."}
            </p>
          </div>

          <button
            onClick={swapLanguages}
            type="button"
            disabled={!fromLang || !toLang}
            className="size-11 shrink-0 rounded-xl bg-gradient-to-br from-cyan-400/20 to-purple-500/20 border border-cyan-400/20 text-cyan-300 text-xl hover:from-cyan-400/30 hover:to-purple-500/30 transition disabled:opacity-40"
            aria-label="Поменять языки"
          >
            ⇄
          </button>

          <div className="flex-1 min-w-0 text-right">
            <p className="text-xs text-zinc-500 mb-1">
            
            </p>

            <p className="font-semibold text-purple-300">
              {toLang.toUpperCase() || "..."}
            </p>
          </div>

        </div>

        {/* Search */}
        <form
          onSubmit={translateWord}
          className="space-y-3"
        >
          <div className="relative">
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="..."
              className="w-full rounded-2xl border border-white/10 bg-[#11111e] px-5 py-5 pr-12 text-white placeholder:text-zinc-600 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/10 transition"
            />

            {word && (
              <button
                type="button"
                onClick={() => {
                  setWord("");
                  setTranslation("");
                  setExamples([]);
                  setError("");
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                aria-label="Очистить"
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !word.trim() || !fromLang || !toLang}
            className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-purple-500 py-4 font-bold text-black shadow-lg shadow-cyan-500/10 hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
           {loading ? (
  // Иконка загрузки
  <div className="flex justify-center ">
    <svg
      className="w-10 h-10 animate-spin text-cyan-400"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-20"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  </div>
) : (
  // Серая иконка перевода
  <div className="flex justify-center py-0 text-zinc-100">
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 5h16" />
      <path d="M7 3v2" />
      <path d="M17 3v2" />
      <path d="M5 9h14" />
      <path d="M8 13l4 4 4-4" />
      <path d="M12 10v7" />
      <path d="M5 21h14" />
    </svg>
  </div>
)}
          </button>
        </form>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Translation */}
        {translation && (
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111e]">

            {/* Original */}
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                 {fromLang.toUpperCase()}
                </p>

                <button
                  type="button"
                  onClick={() => speak(word, fromLang)}
                  className="flex size-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20 transition"
                  aria-label="Озвучить исходное слово"
                >
                  <span className="text-xl">🔊</span>
                </button>
              </div>

              <p className="text-2xl font-semibold">
                {word}
              </p>
            </div>

            <div className="h-px bg-white/10" />

            {/* Translation */}
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-purple-300">
                 {toLang.toUpperCase()}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speak(translation, toLang)}
                    className="flex size-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 transition"
                    aria-label="Озвучить перевод"
                  >
                    <span className="text-xl">🔊</span>
                  </button>

                  <button
                    type="button"
                    onClick={addToVocabulary}
                    disabled={saving || saved}
                    className={`flex size-10 items-center justify-center rounded-xl transition ${
                      saved
                        ? "bg-green-500/10 text-green-400"
                        : "bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20"
                    } disabled:cursor-not-allowed`}
                    aria-label="Добавить в словарь"
                  >
                    {saving ? (
                      <span className="animate-spin text-xl">◌</span>
                    ) : saved ? (
                      <span className="text-xl">✓</span>
                    ) : (
                      <span className="text-2xl">+</span>
                    )}
                  </button>
                </div>
              </div>

              <p className="text-2xl font-semibold text-cyan-300">
                {translation}
              </p>

              {saveMessage && (
                <p
                  className={`text-sm ${
                    saved ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {saveMessage}
                </p>
              )}
            </div>

          </section>
        )}

        {/* Other translations */}
        {examples.length > 0 && (
          <section className="space-y-4">

            <div className="flex items-center justify-between">
              

           
            </div>

            <div className="space-y-3">
              {examples.map((example, index) => (
                <div
                  key={`${example.original}-${index}`}
                  className="rounded-2xl border border-white/10 bg-[#11111e] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">
                      {example.original}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        speak(example.original, fromLang)
                      }
                      className="rounded-lg bg-cyan-400/10 px-3 py-2 text-cyan-300 hover:bg-cyan-400/20 transition"
                      aria-label="Озвучить исходный вариант"
                    >
                      🔊
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <p className="text-purple-300">
                      {example.translated}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        speak(example.translated, toLang)
                      }
                      className="rounded-lg bg-purple-500/10 px-3 py-2 text-purple-300 hover:bg-purple-500/20 transition"
                      aria-label="Озвучить перевод"
                    >
                      🔊
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </section>
        )}

        {/* Empty state */}
    


      </div>
    </main>
  );
}
