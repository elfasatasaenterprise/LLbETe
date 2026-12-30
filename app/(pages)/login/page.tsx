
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
    <main className="relative min-h-[80dvh] bg-black text-white flex flex-col justify-center items-center gap-16 px-5 py-10 max-w-md mx-auto overflow-hidden">

      {/* Background glow */}
      <div className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full opacity-70 blur-3xl bg-[#800080]" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 w-72 h-72 rounded-full opacity-40 blur-3xl bg-[#00FFFF]" />

    

      {/* Google button - icon only */}
      <section className="relative z-10 w-full max-w-[280px]">
        <div
          className="p-[1.5px] rounded-2xl"
          style={{
            background: "linear-gradient(90deg, #7B05EB, #FF8A35)",
          }}
        >
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            aria-label="Sign in with Google"
            title="Google"
            className="w-full h-16 rounded-[14px] bg-neutral-950 flex items-center justify-center active:scale-[0.96] transition disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-7 h-7" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.26 2.69 1.28 6.61l3.66 2.84C5.81 6.86 8.65 5 12 5z" />
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.76 2.91c2.2-2.03 3.66-5.02 3.66-8.73z" />
              <path fill="#FBBC05" d="M4.94 14.55c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L1.28 7.53C.47 9.15 0 10.97 0 12.91s.47 3.76 1.28 5.38l3.66-3.74z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.76-2.91c-1.08.72-2.45 1.16-4.17 1.16-3.35 0-6.19-2.26-7.2-5.3l-3.66 2.84C3.26 21.31 7.31 24 12 24z" />
            </svg>
          </button>
        </div>
      </section>

    </main>
  );
}
