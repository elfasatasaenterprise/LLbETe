
import { Suspense } from "react";
import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import LanguagesSettings from "@/app/components/profile/LanguagesSettings";

async function ProfileDetails() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user;
  const initial = user.name?.charAt(0).toUpperCase() || "U";

  return (
    <div className="mx-auto w-full max-w-md space-y-4">

      {/* Profile */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111116] p-5">
        <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-purple-700/20 blur-3xl" />

        <div className="relative flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-purple-500/40 bg-gradient-to-br from-purple-700 to-[#17101f] text-2xl font-bold text-white">
            {user.image ? (
              <img
                src={user.image}
                alt="Avatar"
                className="h-full w-full object-cover"
              />
            ) : (
              initial
            )}
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-white">
              {user.name || "User"}
            </h2>

            <p className="truncate text-xs text-gray-400">
              {user.email}
            </p>

            <div className="mt-2 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00FFB2]" />
              <span className="text-[10px] text-[#00FFB2]">
                Google
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Information */}
      <section className="rounded-2xl border border-white/10 bg-[#111116] p-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
            <svg
              className="h-5 w-5 shrink-0 text-purple-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
            </svg>

            <div className="min-w-0">
              <p className="truncate text-sm text-white">
                {user.name || "Not specified"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
            <svg
              className="h-5 w-5 shrink-0 text-purple-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>

            <div className="min-w-0">
              <p className="truncate text-sm text-white">
                {user.email || "Not specified"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Learning languages */}
      <LanguagesSettings />

      {/* Sign out */}
      <section className="rounded-2xl border border-red-500/10 bg-[#111116] p-4">
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button
            type="submit"
            aria-label="Sign out"
            title="Sign out"
            className="flex w-full items-center justify-center rounded-xl bg-red-500/10 p-3.5 text-red-400 transition hover:bg-red-500/20 active:scale-[0.98]"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </svg>
          </button>
        </form>
      </section>

      <p className="pb-3 text-center text-[10px] text-gray-600">
        LLbETE
      </p>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <main className="min-h-screen px-4 pb-28 pt-6 text-white">
      <Suspense
        fallback={
          <div className="mx-auto max-w-md animate-pulse rounded-2xl bg-[#111116] p-6">
            <div className="h-5 w-32 rounded bg-white/10" />
            <div className="mt-4 h-16 rounded-xl bg-white/5" />
          </div>
        }
      >
        <ProfileDetails />
      </Suspense>
    </main>
  );
}
