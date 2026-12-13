"use client";

import { useState, useEffect } from "react";

interface Language {
  code: string;
  speechCode: string;
  dictCode?: string;
  name: string;
  flag: string;
}

const LANGUAGES: Language[] = [
  { code: "en", speechCode: "en-US", dictCode: "en", name: "English", flag: "🇺🇸" },
  { code: "ru", speechCode: "ru-RU", dictCode: "ru", name: "Русский", flag: "🇷🇺" },
  { code: "uz", speechCode: "uz-UZ", name: "Oʻzbek", flag: "🇺🇿" },
  { code: "es", speechCode: "es-ES", dictCode: "es", name: "Español", flag: "🇪🇸" },
  { code: "fr", speechCode: "fr-FR", dictCode: "fr", name: "Français", flag: "🇫🇷" },
  { code: "de", speechCode: "de-DE", dictCode: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "it", speechCode: "it-IT", dictCode: "it", name: "Italiano", flag: "🇮🇹" },
  { code: "tr", speechCode: "tr-TR", dictCode: "tr", name: "Türkçe", flag: "🇹🇷" },
  { code: "ko", speechCode: "ko-KR", dictCode: "ko", name: "한국어", flag: "🇰🇷" },
  { code: "ja", speechCode: "ja-JP", dictCode: "ja", name: "日本語", flag: "🇯🇵" },
  { code: "zh-CN", speechCode: "zh-CN", dictCode: "zh", name: "中文", flag: "🇨🇳" },
  { code: "ar", speechCode: "ar-SA", dictCode: "ar", name: "العربية", flag: "🇸🇦" },
];

const QUICK_WORDS = ["world", "hello", "journey", "friend", "tomorrow"];

interface WordInfo {
  phonetic: string;
  readingHint: string;
  audioUrl: string;
  definition: string;
  example: string;
}

interface HistoryItem {
  id: string;
  source: string;
  translated: string;
  from: string;
  to: string;
}

function buildReadingHint(text: string, langCode: string): string {
  const clean = text.trim();
  if (!clean) return "";

  if (langCode === "ru") {
    const map: Record<string, string> = {
      а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo", ж: "zh",
      з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
      п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts",
      ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
    };
    return clean
      .toLowerCase()
      .split("")
      .map((ch) => (ch in map ? map[ch] : ch))
      .join("");
  }

  return "";
}

function pickBestVoice(speechCode: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const exact = voices.find((v) => v.lang.toLowerCase() === speechCode.toLowerCase());
  if (exact) return exact;

  const prefix = speechCode.split("-")[0].toLowerCase();
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
}

export default function Page() {
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("ru");
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [wordInfo, setWordInfo] = useState<WordInfo | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const srcLang = LANGUAGES.find((l) => l.code === sourceLang) || LANGUAGES[0];
  const tgtLang = LANGUAGES.find((l) => l.code === targetLang) || LANGUAGES[1];

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  useEffect(() => {
    const text = sourceText.trim();
    if (!text) {
      setTranslatedText("");
      setWordInfo(null);
      return;
    }

    const timer = setTimeout(() => {
      runLookup(text);
    }, 450);

    return () => clearTimeout(timer);
  }, [sourceText, sourceLang, targetLang]);

  async function runLookup(text: string) {
    if (sourceLang === targetLang) {
      setTranslatedText(text);
      setWordInfo({
        phonetic: "",
        readingHint: buildReadingHint(text, sourceLang),
        audioUrl: "",
        definition: "",
        example: `Example: "${text}"`,
      });
      return;
    }

    setLoading(true);
    try {
      const isSingleWord = !text.includes(" ") && text.length <= 35;
      const requests: Promise<Response>[] = [
        fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
            text
          )}&langpair=${sourceLang}|${targetLang}`
        ),
      ];

      if (isSingleWord && srcLang.dictCode) {
        requests.push(
          fetch(
            `https://api.dictionaryapi.dev/api/v2/entries/${
              srcLang.dictCode
            }/${encodeURIComponent(text.toLowerCase())}`
          )
        );
      }

      const [transRes, dictRes] = await Promise.all(requests);

      let nextTranslated = "";
      if (transRes.ok) {
        const transData = await transRes.json();
        nextTranslated = transData?.responseData?.translatedText || "";
        setTranslatedText(nextTranslated);
      }

      let phonetic = "";
      let audioUrl = "";
      let definition = "";
      let example = "";

      if (dictRes && dictRes.ok) {
        const dictData = await dictRes.json();
        const entry = dictData[0];

        phonetic =
          entry?.phonetic ||
          entry?.phonetics?.find((p: { text?: string }) => p.text)?.text ||
          "";

        audioUrl =
          entry?.phonetics?.find((p: { audio?: string }) => p.audio)?.audio ||
          "";

        for (const meaning of entry?.meanings || []) {
          for (const def of meaning.definitions || []) {
            if (!definition && def.definition) definition = def.definition;
            if (!example && def.example) example = def.example;
          }
          if (definition && example) break;
        }
      }

      if (!example) {
        example =
          sourceLang === "en"
            ? `I use "${text}" every day.`
            : `"${text}"`;
      }

      setWordInfo({
        phonetic,
        readingHint: buildReadingHint(text, sourceLang),
        audioUrl,
        definition,
        example,
      });

      if (nextTranslated) {
        setHistory((prev) => {
          const filtered = prev.filter(
            (item) =>
              !(
                item.source.toLowerCase() === text.toLowerCase() &&
                item.from === sourceLang &&
                item.to === targetLang
              )
          );
          return [
            {
              id: `${Date.now()}`,
              source: text,
              translated: nextTranslated,
              from: sourceLang,
              to: targetLang,
            },
            ...filtered,
          ].slice(0, 6);
        });
      }
    } catch {
      setTranslatedText("Ошибка сети");
    } finally {
      setLoading(false);
    }
  }

  function speakText(text: string, speechCode: string, rate = 0.95, audioUrl?: string) {
    const clean = text.trim();
    if (!clean) return;

    if (audioUrl && rate >= 0.9) {
      const audio = new Audio(audioUrl);
      audio.play().catch(() => speakWithSpeechSynthesis(clean, speechCode, rate));
      return;
    }

    speakWithSpeechSynthesis(clean, speechCode, rate);
  }

  function speakWithSpeechSynthesis(text: string, speechCode: string, rate: number) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechCode;
    utterance.rate = rate;

    const voice = pickBestVoice(speechCode);
    if (voice) {
      utterance.voice = voice;
    }

    window.speechSynthesis.speak(utterance);
  }

  function handleSwap() {
    const prevSource = sourceText;
    const prevTranslated = translatedText;
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(prevTranslated);
    setTranslatedText(prevSource);
  }

  async function handleCopy() {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // игнорируем ошибку буфера обмена на неподдерживаемых устройствах
    }
  }

  return (
    <main className="min-h-screen bg-black text-white px-4 py-5 max-w-md mx-auto flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Переводчик</h1>
          <p className="text-xs text-neutral-400">
            Перевод, как читается, примеры и озвучка
          </p>
        </div>
      </header>

      {/* Быстрые слова */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {QUICK_WORDS.map((word) => (
          <button
            key={word}
            type="button"
            onClick={() => {
              setSourceLang("en");
              setTargetLang("ru");
              setSourceText(word);
            }}
            className="shrink-0 px-3 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 active:bg-neutral-800"
          >
            {word}
          </button>
        ))}
      </div>

      {/* Выбор языков */}
      <section className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-neutral-950 border border-neutral-800 rounded-2xl p-2">
        <select
          aria-label="Исходный язык"
          value={sourceLang}
          onChange={(e) => setSourceLang(e.target.value)}
          className="w-full bg-neutral-900 text-white text-sm rounded-xl px-2.5 py-2.5 border border-neutral-800 outline-none"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code} className="bg-neutral-900 text-white">
              {lang.flag} {lang.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Поменять языки местами"
          className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-base active:bg-neutral-800"
        >
          ⇄
        </button>

        <select
          aria-label="Язык перевода"
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
          className="w-full bg-neutral-900 text-white text-sm rounded-xl px-2.5 py-2.5 border border-neutral-800 outline-none"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code} className="bg-neutral-900 text-white">
              {lang.flag} {lang.name}
            </option>
          ))}
        </select>
      </section>

      {/* Ввод текста */}
      <section className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-neutral-400">
          <span>
            {srcLang.flag} {srcLang.name}
          </span>
          {sourceText && (
            <button
              type="button"
              onClick={() => {
                setSourceText("");
                setTranslatedText("");
                setWordInfo(null);
              }}
              className="text-neutral-400 active:text-white"
            >
              Очистить
            </button>
          )}
        </div>

        <textarea
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder="Введите слово или фразу..."
          rows={3}
          className="w-full bg-transparent text-white placeholder-neutral-500 text-base leading-relaxed resize-none outline-none"
        />

        <div className="flex items-center gap-2 pt-1 border-t border-neutral-900">
          <button
            type="button"
            disabled={!sourceText.trim()}
            onClick={() =>
              speakText(
                sourceText,
                srcLang.speechCode,
                0.95,
                !sourceText.trim().includes(" ") ? wordInfo?.audioUrl : undefined
              )
            }
            className="flex-1 py-2.5 px-3 rounded-xl bg-white text-black font-medium text-sm disabled:opacity-30 active:bg-neutral-200"
          >
            🔊 Озвучить
          </button>

          <button
            type="button"
            disabled={!sourceText.trim()}
            onClick={() => speakText(sourceText, srcLang.speechCode, 0.72)}
            className="py-2.5 px-3 rounded-xl bg-neutral-900 border border-neutral-800 text-white text-xs disabled:opacity-30 active:bg-neutral-800"
          >
            🐢 Медленно
          </button>
        </div>
      </section>

      {/* Перевод */}
      <section className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-neutral-400">
          <span>
            {tgtLang.flag} {tgtLang.name}
          </span>
          <span>{loading ? "Перевожу..." : "Перевод"}</span>
        </div>

        <div className="min-h-[64px] text-lg font-medium text-white break-words">
          {loading ? (
            <span className="text-neutral-500 text-base">Загрузка...</span>
          ) : (
            translatedText || <span className="text-neutral-600 text-base">Здесь появится перевод</span>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1 border-t border-neutral-900">
          <button
            type="button"
            disabled={!translatedText}
            onClick={() => speakText(translatedText, tgtLang.speechCode, 0.95)}
            className="flex-1 py-2.5 px-3 rounded-xl bg-neutral-900 border border-neutral-800 text-white text-sm font-medium disabled:opacity-30 active:bg-neutral-800"
          >
            🔊 Озвучить перевод
          </button>

          <button
            type="button"
            disabled={!translatedText}
            onClick={handleCopy}
            className="py-2.5 px-3.5 rounded-xl bg-neutral-900 border border-neutral-800 text-white text-xs disabled:opacity-30 active:bg-neutral-800"
          >
            {copied ? "✓ Скопировано" : "Копировать"}
          </button>
        </div>
      </section>

      {/* Как читается и пример */}
      {wordInfo && sourceText.trim() && (
        <section className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 flex flex-col gap-2.5">
          <div className="text-xs uppercase tracking-wider text-neutral-400">
            Чтение и пример
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold text-white">
              {sourceText.trim()}
            </span>
            {wordInfo.phonetic && (
              <span className="px-2.5 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-xs text-neutral-200">
                {wordInfo.phonetic}
              </span>
            )}
            {wordInfo.readingHint && (
              <span className="px-2.5 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-xs text-neutral-300">
                ~ {wordInfo.readingHint}
              </span>
            )}
          </div>

          {wordInfo.definition && (
            <p className="text-xs text-neutral-300 leading-relaxed">
              <span className="text-neutral-500">Значение: </span>
              {wordInfo.definition}
            </p>
          )}

          {wordInfo.example && (
            <div className="bg-neutral-900/80 border border-neutral-800/80 rounded-xl p-2.5 flex items-start justify-between gap-2">
              <p className="text-xs text-neutral-200 leading-relaxed">
                <span className="text-neutral-400 block mb-0.5">Пример:</span>
                {wordInfo.example}
              </p>
              <button
                type="button"
                onClick={() => speakText(wordInfo.example, srcLang.speechCode, 0.9)}
                aria-label="Озвучить пример"
                className="shrink-0 w-9 h-9 rounded-lg bg-neutral-800 flex items-center justify-center text-sm active:bg-neutral-700"
              >
                🔊
              </button>
            </div>
          )}
        </section>
      )}

      {/* История */}
      {history.length > 0 && (
        <section className="flex flex-col gap-2 pb-4">
          <div className="text-xs text-neutral-400">Недавние</div>
          <div className="flex flex-col gap-1.5">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSourceLang(item.from);
                  setTargetLang(item.to);
                  setSourceText(item.source);
                }}
                className="w-full text-left px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-900 active:bg-neutral-900 flex items-center justify-between gap-2"
              >
                <span className="text-xs text-white truncate">{item.source}</span>
                <span className="text-xs text-neutral-400 truncate">
                  {item.translated}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}