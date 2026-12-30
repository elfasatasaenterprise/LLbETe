
"use client";

import { useEffect, useState } from "react";

const LANGUAGES = [
  { code: "eng", name: "English", flag: "🇬🇧" },
  { code: "zh", name: "中文", flag: "🇨🇳" },
  { code: "hi", name: "हिन्दी", flag: "🇮🇳" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "ar", name: "العربية", flag: "🇸🇦" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "bn", name: "বাংলা", flag: "🇧🇩" },
  { code: "pt", name: "Português", flag: "🇵🇹" },
  { code: "ru", name: "Русский", flag: "🇷🇺" },
  { code: "ur", name: "اردو", flag: "🇵🇰" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "ja", name: "日本語", flag: "🇯🇵" },
  { code: "uz", name: "O‘zbek", flag: "🇺🇿" },
  { code: "kzh", name: "Қазақша", flag: "🇰🇿" },
  { code: "tr", name: "Türkçe", flag: "🇹🇷" },
];

export default function LanguagesSettings() {
  const [languages, setLanguages] = useState<string[]>([]);
  const [nativeLanguage, setNativeLanguage] = useState("");
  const [learningLanguage, setLearningLanguage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showNativeOptions, setShowNativeOptions] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [replaceFor, setReplaceFor] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const savedNative = localStorage.getItem("user_default_lang");
    const savedLearning = localStorage.getItem("user_learning_lang");

    if (savedNative) {
      setNativeLanguage(savedNative);
    }

    async function loadLanguages() {
      try {
        const response = await fetch("/api/users/languages", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load languages");
        }

        const selected: string[] = data.user_select_langs ?? [];

        setLanguages(selected);

        // Восстанавливаем последний выбранный язык.
        const activeLanguage =
          savedLearning && selected.includes(savedLearning)
            ? savedLearning
            : selected[selected.length - 1] ?? "";

        setLearningLanguage(activeLanguage);

        if (activeLanguage) {
          localStorage.setItem("user_learning_lang", activeLanguage);
        } else {
          localStorage.removeItem("user_learning_lang");
        }
      } catch (error) {
        console.error(error);
        setMessage(
          error instanceof Error ? error.message : "Loading error"
        );
      } finally {
        setLoading(false);
      }
    }

    loadLanguages();
  }, []);

  const native = LANGUAGES.find(
    (item) => item.code === nativeLanguage
  );

  const activeLearning = LANGUAGES.find(
    (item) => item.code === learningLanguage
  );

  function selectNativeLanguage(code: string) {
    if (languages.includes(code)) return;

    setNativeLanguage(code);
    localStorage.setItem("user_default_lang", code);
    setShowNativeOptions(false);
    setMessage("");
  }

  async function addLanguage(code: string) {
    if (
      saving ||
      languages.includes(code) ||
      languages.length >= 3 ||
      code === nativeLanguage
    ) return;

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/users/languages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_select_langs: code }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not add language");
      }

      const updatedLanguages: string[] = data.user_select_langs ?? [];

      setLanguages(updatedLanguages);
      setLearningLanguage(code);

      // Сохраняем язык, который пользователь выбрал изучать сейчас.
      localStorage.setItem("user_learning_lang", code);

      // Автоматически закрываем список.
      setShowOptions(false);
      setOpenMenu(null);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Saving error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeLanguage(code: string) {
    if (saving) return;

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/users/languages", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_select_langs: code }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not remove language");
      }

      const updatedLanguages: string[] = data.user_select_langs ?? [];

      setLanguages(updatedLanguages);
      setOpenMenu(null);
      setReplaceFor(null);

      // Если удалили активный язык, выбираем последний оставшийся.
      if (learningLanguage === code) {
        const nextLanguage =
          updatedLanguages[updatedLanguages.length - 1] ?? "";

        setLearningLanguage(nextLanguage);

        if (nextLanguage) {
          localStorage.setItem("user_learning_lang", nextLanguage);
        } else {
          localStorage.removeItem("user_learning_lang");
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Removing error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function replaceLanguage(oldCode: string, newCode: string) {
    if (saving) return;

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/users/languages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          old_language: oldCode,
          new_language: newCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not replace language");
      }

      const updatedLanguages: string[] = data.user_select_langs ?? [];

      setLanguages(updatedLanguages);
      setReplaceFor(null);
      setOpenMenu(null);

      // Если заменили активный язык, сохраняем новый.
      if (learningLanguage === oldCode) {
        setLearningLanguage(newCode);
        localStorage.setItem("user_learning_lang", newCode);
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Replacement error"
      );
    } finally {
      setSaving(false);
    }
  }

  const selectedCount = languages.length;
  const maxReached = selectedCount >= 3;

  return (
    <section className="space-y-4">

      {/* Native language */}
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-4">


        <button
          type="button"
          onClick={() => setShowNativeOptions(!showNativeOptions)}
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:bg-white/[0.07]"
        >
          <span className="text-2xl">
            {native?.flag ?? "@%/#&=!*"}
          </span>

          <span className="flex-1 text-sm font-semibold text-white">
            {native?.name ?? "Choose language"}
          </span>

          <svg
            className={`h-5 w-5 text-gray-400 transition-transform ${
              showNativeOptions ? "rotate-180" : ""
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
          
        </button>

        {showNativeOptions && (
          <div className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-[#17171e] p-2">
            {LANGUAGES.map((language) => {
              const alreadyLearning = languages.includes(language.code);

              return (
                <button
                  key={language.code}
                  type="button"
                  disabled={alreadyLearning}
                  onClick={() => selectNativeLanguage(language.code)}
                  aria-label={language.name}
                  className={`flex w-full items-center justify-between rounded-lg p-3 transition ${
                    alreadyLearning
                      ? "cursor-not-allowed opacity-30"
                      : "hover:bg-white/5"
                  } ${
                    nativeLanguage === language.code
                      ? "bg-purple-500/15"
                      : ""
                  }`}
                >
                  <span className="text-2xl">{language.flag} </span>{language.name}

                  {nativeLanguage === language.code && (
                    <svg
                      className="h-5 w-5 text-[#00FFB2]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Learning languages */}
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-4">

        <div className="mb-4 flex items-center justify-between">
    <svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="white"
  strokeWidth="1.7"
  strokeLinecap="round"
  strokeLinejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="M2 12h20" />
  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  <path d="M4.5 6.5h15" />
  <path d="M4.5 17.5h15" />
</svg>

          <div className="rounded-xl border border-purple-500/20 bg-purple-500/10 px-3 py-2">
            <span className="text-lg font-bold text-purple-300">
              {selectedCount}/3
            </span>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-[#00FFB2] transition-all"
            style={{ width: `${(selectedCount / 3) * 100}%` }}
          />
        </div>

        {loading ? (
          <div className="space-y-2">
            <div className="h-16 animate-pulse rounded-xl bg-white/5" />
            <div className="h-16 animate-pulse rounded-xl bg-white/5" />
          </div>
        ) : (
          <>
            {/* Current learning language */}
            {activeLearning && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#00FFB2]/30 bg-[#00FFB2]/[0.06] p-3">
                <span className="text-3xl">
                  {activeLearning.flag}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white">
                    {activeLearning.name}
                  </p>
                  <p className="text-[11px] text-[#00FFB2]">
                    ●
                  </p>
                </div>

                <span className="rounded-lg bg-[#00FFB2]/10 px-2 py-1 text-xs text-[#00FFB2]">
                  ✓
                </span>
              </div>
            )}

            {/* Selected languages */}
            <div className="space-y-2">
              {languages.map((code) => {
                const language = LANGUAGES.find(
                  (item) => item.code === code
                );

                if (!language) return null;

                const isActive = learningLanguage === code;

                return (
                  <div key={code}>
                    <div
                      className={`relative flex items-center gap-3 rounded-xl border p-3 transition ${
                        isActive
                          ? "border-[#00FFB2]/30 bg-[#00FFB2]/[0.05]"
                          : "border-purple-500/20 bg-purple-500/[0.06]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setLearningLanguage(code);
                          localStorage.setItem("user_learning_lang", code);
                          setOpenMenu(null);
                          setReplaceFor(null);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        aria-label={`Select ${language.name} as current learning language`}
                      >
                        <span className="text-2xl">
                          {language.flag}
                        </span>

                        <span className="text-sm font-semibold text-white">
                          {language.name}
                        </span>

                        {isActive && (
                          <svg
                            className="ml-auto h-5 w-5 shrink-0 text-[#00FFB2]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <path d="m5 12 4 4L19 6" />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenu(openMenu === code ? null : code)
                        }
                        disabled={saving}
                        aria-label={`Options for ${language.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-white/10 hover:text-white"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5"
                          fill="currentColor"
                        >
                          <circle cx="5" cy="12" r="1.8" />
                          <circle cx="12" cy="12" r="1.8" />
                          <circle cx="19" cy="12" r="1.8" />
                        </svg>
                      </button>

                      {openMenu === code && (
                        <div className="absolute right-3 top-12 z-20 flex overflow-hidden rounded-xl border border-white/10 bg-[#20202a] p-1 shadow-xl">
                          <button
                            type="button"
                            onClick={() => {
                              setReplaceFor(
                                replaceFor === code ? null : code
                              );
                              setOpenMenu(null);
                            }}
                            aria-label="Change language"
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="h-5 w-5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                            >
                              <path d="M16 3h5v5M4 20 21 3M8 21H3v-5M3 16 10 9" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeLanguage(code)}
                            disabled={saving}
                            aria-label="Remove language"
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="h-5 w-5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                            >
                              <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Replacement choices */}
                    {replaceFor === code && (
                      <div className="mt-2 rounded-xl border border-white/10 bg-[#17171e] p-2">
                        <div className="max-h-48 space-y-1 overflow-y-auto">
                          {LANGUAGES.filter(
                            (item) => item.code !== code
                          ).map((item) => {
                            const unavailable =
                              languages.includes(item.code) ||
                              item.code === nativeLanguage;

                            return (
                              <button
                                key={item.code}
                                type="button"
                                disabled={saving || unavailable}
                                onClick={() =>
                                  replaceLanguage(code, item.code)
                                }
                                aria-label={`Replace with ${item.name}`}
                                className={`flex w-full items-center justify-between rounded-lg p-3 transition ${
                                  unavailable
                                    ? "cursor-not-allowed opacity-30"
                                    : "hover:bg-white/5"
                                }`}
                              >
                                <span className="text-2xl">
                                  {item.flag}
                                </span>
                                {unavailable && (
                                  <span className="text-xs text-gray-500">
                                    ✓
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => setReplaceFor(null)}
                          aria-label="Cancel"
                          className="mt-2 flex w-full justify-center rounded-lg bg-white/5 p-2 text-gray-400 hover:bg-white/10"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="m18 6-12 12M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add language */}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowOptions(!showOptions)}
                disabled={saving || maxReached}
                aria-label="Add learning language"
                className="flex h-12 w-full items-center justify-center rounded-xl border border-[#00FFB2]/20 bg-[#00FFB2]/[0.06] text-[#00FFB2] transition hover:bg-[#00FFB2]/10 disabled:cursor-not-allowed disabled:opacity-30"
              >
                {showOptions ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m18 6-12 12M6 6l12 12" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                )}
              </button>

              {showOptions && (
                <div className="mt-2 rounded-xl border border-white/10 bg-[#17171e] p-2">
                  <div className="grid grid-cols-5 gap-2">
                    {LANGUAGES.map((language) => {
                      const alreadySelected =
                        languages.includes(language.code);

                      const isNative =
                        language.code === nativeLanguage;

                      const unavailable =
                        alreadySelected || isNative || maxReached;

                      return (
                        <button
                          key={language.code}
                          type="button"
                          disabled={saving || unavailable}
                          onClick={() => addLanguage(language.code)}
                          aria-label={language.name}
                          title={language.name}
                          className={`flex aspect-square items-center justify-center rounded-xl text-2xl transition ${
                            unavailable
                              ? "cursor-not-allowed opacity-25"
                              : "hover:bg-white/10 active:scale-95"
                          }`}
                        >
                          {language.flag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {message && (
          <p
            aria-live="polite"
            className="mt-3 text-center text-xs text-gray-400"
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
