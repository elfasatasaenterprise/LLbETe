import { requireAuth } from "@/lib/auth-guard";
import { ReactNode } from "react";

export default async function AuthContent({
  children,
}: {
  children: ReactNode;
}) {
  await requireAuth();

  return <>{children}</>;
}