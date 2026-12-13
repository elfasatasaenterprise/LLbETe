"use client";

import { signIn } from "next-auth/react";

export default function LoginPage() {
  return (
    <main>
      <h1>Learning Language</h1>

      <button
        onClick={() =>
          signIn("google", {
            redirectTo: "/profile",
          })
        }
      >
        Continue with Google
      </button>
    </main>
  );
}