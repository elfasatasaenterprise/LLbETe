"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);

  function handleGoogleSignIn() {
    setLoading(true);
    signIn("google", { redirectTo: "/" });
  }

  return (
    <main className="relative min-h-[100dvh] bg-black text-white flex flex-col gap-8 px-5 pt-6 pb-10 max-w-md mx-auto overflow-hidden">
      {/* Мягкое фоновое свечение фирменных цветов */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full opacity-25 blur-3xl"
        style={{ backgroundColor: "#7B05EB" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-20 w-72 h-72 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: "#FF8A35" }}
      />

      {/* Основной блок */}
      <section className="relative z-10 flex flex-col gap-6">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-3xl font-bold tracking-tight leading-tight">
            Learning{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, #7B05EB 0%, #FF8A35 100%)",
              }}
            >
              Language
            </span>
          </h1>
          <p className="text-sm text-neutral-400 leading-relaxed">
            Переводи слова, слушай живое произношение и запоминай примеры каждый день.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-neutral-950/90 border border-neutral-800/90 p-3 flex flex-col gap-1">
            <span className="text-base">🌍</span>
            <span className="text-xs font-medium text-white">12+ языков</span>
            <span className="text-[11px] text-neutral-500">Быстрый перевод</span>
          </div>

          <div className="rounded-2xl bg-neutral-950/90 border border-neutral-800/90 p-3 flex flex-col gap-1">
            <span className="text-base">🔊</span>
            <span className="text-xs font-medium text-white">Озвучка</span>
            <span className="text-[11px] text-neutral-500">Обычная и 0.7x</span>
          </div>

          <div className="rounded-2xl bg-neutral-950/90 border border-neutral-800/90 p-3 flex flex-col gap-1">
            <span className="text-base">📖</span>
            <span className="text-xs font-medium text-white">Примеры</span>
            <span className="text-[11px] text-neutral-500">Чтение и смысл</span>
          </div>
        </div>
      </section>

      {/* Блок с кнопкой входа */}
      <footer className="relative z-10 flex flex-col gap-3">
        <div
          className="p-[1.5px] rounded-2xl"
          style={{
            background: "linear-gradient(90deg, #7B05EB 0%, #FF8A35 100%)",
          }}
        >
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full py-3.5 px-4 rounded-[14px] bg-neutral-950 text-white font-medium text-sm flex items-center justify-center gap-3 active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.26 2.69 1.28 6.61l3.66 2.84C5.81 6.86 8.65 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.76 2.91c2.2-2.03 3.66-5.02 3.66-8.73z"
              />
              <path
                fill="#FBBC05"
                d="M4.94 14.55c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L1.28 7.53C.47 9.15 0 10.97 0 12.91s.47 3.76 1.28 5.38l3.66-3.74z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.76-2.91c-1.08.72-2.45 1.16-4.17 1.16-3.35 0-6.19-2.26-7.2-5.3l-3.66 2.84C3.26 21.31 7.31 24 12 24z"
              />
            </svg>

            <span>{loading ? "Входим..." : "Continue with Google"}</span>
          </button>
        </div>

        <p className="text-[11px] text-center text-neutral-500">
          Вход занимает пару секунд через ваш аккаунт Google
        </p>
      </footer>
    </main>
  );
}