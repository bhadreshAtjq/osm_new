import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { EvaluatorSidebar } from "@/components/evaluator/evaluator-sidebar";

export default async function EvaluatorDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session || session.user.role !== "evaluator") {
    redirect("/auth/login");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <EvaluatorSidebar userName={session.user.name} userEmail={session.user.email} />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-6 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
