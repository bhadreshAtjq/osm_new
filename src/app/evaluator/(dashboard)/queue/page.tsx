import { getBookletsForEvaluator } from "@/actions/booklets";
import Link from "next/link";

export default async function EvaluatorQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ finalized?: string }>;
}) {
  const { finalized } = await searchParams;
  const queue = await getBookletsForEvaluator();

  return (
    <div>
      {finalized && (
        <div className="mb-6 border border-black bg-black text-white p-4 flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium">Booklet evaluated and finalized successfully!</span>
          </div>
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-xl font-semibold text-black">My queue</h1>
        <p className="text-sm text-gray-500 mt-1">Booklets assigned to you for evaluation</p>
      </div>

      {queue.length === 0 ? (
        <div className="border border-gray-200 px-6 py-12 text-center">
          <p className="text-sm text-gray-500">No papers assigned to you yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {queue.map((item: any) => (
            <div key={item.paper.id} className="border border-gray-200">
              <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
                <h2 className="text-sm font-medium text-black">{item.paper.title}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{item.paper.subject}</p>
              </div>

              {item.booklets.length === 0 ? (
                <div className="px-4 py-6 text-center">
                  <p className="text-sm text-gray-400">No booklets in this paper yet.</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="px-4 py-2 text-left font-medium text-gray-600">Code</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">Status</th>
                      <th className="px-4 py-2 text-right font-medium text-gray-600">Marks</th>
                      <th className="px-4 py-2 text-right font-medium text-gray-600"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {item.booklets.map((booklet: any) => (
                      <tr key={booklet.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-2 font-mono text-xs text-gray-800">
                          {booklet.internalCode}
                        </td>
                        <td className="px-4 py-2">
                          <StatusBadge status={booklet.status} />
                        </td>
                        <td className="px-4 py-2 text-right font-mono text-xs text-gray-600">
                          {booklet.totalMarks !== null ? booklet.totalMarks : "—"}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Link
                             href={`/evaluator/evaluate/${booklet.id}`}
                            className={`text-xs font-medium px-3 py-1 transition-colors ${
                              booklet.status === "evaluated"
                                ? "text-gray-400 border border-gray-200"
                                : "bg-black text-white hover:bg-gray-800"
                            }`}
                          >
                            {booklet.status === "evaluated" ? "View" : booklet.status === "in_progress" ? "Continue" : "Evaluate"}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "border-gray-300 text-gray-500",
    in_progress: "border-gray-700 text-gray-700",
    evaluated: "bg-black text-white border-black",
    review: "border-gray-400 text-gray-600 italic",
  };

  const labels: Record<string, string> = {
    pending: "Pending",
    in_progress: "In progress",
    evaluated: "Evaluated",
    review: "Review",
  };

  return (
    <span className={`text-xs font-mono px-2 py-0.5 border ${styles[status] || styles.pending}`}>
      {labels[status] || status}
    </span>
  );
}
