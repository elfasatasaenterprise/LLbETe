import { Suspense } from "react";
import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";

async function ProfileDetails() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <>
      <p>Name: {session.user.name}</p>
      <p>Email: {session.user.email}</p>

      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button type="submit">Выйти</button>
      </form>
    </>
  );
}

export default function ProfilePage() {
  return (
    <main>
      <h1>Profile</h1>

      <Suspense fallback={<p>Загрузка профиля...</p>}>
        <ProfileDetails />
      </Suspense>
    </main>
  );
}