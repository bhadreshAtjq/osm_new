import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function EvaluatorLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session || session.user.role !== "evaluator") {
    redirect("/auth/login");
  }

  return children;
}
