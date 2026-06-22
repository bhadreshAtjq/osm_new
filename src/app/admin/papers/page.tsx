import Link from "next/link";
import { getPapers } from "@/actions/papers";

export default async function PapersPage() {
  const papers = await getPapers();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-black">Papers</h1>
          <p className="text-sm text-gray-500 mt-1">Manage examination papers</p>
        </div>
        <Link
          href="/admin/papers/new"
          className="bg-black text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 transition-colors"
        >
          Create paper
        </Link>
      </div>

      {papers.length === 0 ? (
        <div className="border border-gray-200 px-6 py-12 text-center">
          <p className="text-sm text-gray-500">No papers yet.</p>
          <Link
            href="/admin/papers/new"
            className="mt-2 inline-block text-sm text-gray-800 underline underline-offset-4"
          >
            Create your first paper
          </Link>
        </div>
      ) : (
        <div className="border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left font-medium text-gray-600">Title</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Subject</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Exam date</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Booklets</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Questions</th>
              </tr>
            </thead>
            <tbody>
              {papers.map((paper: any) => (
                <tr key={paper.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/papers/${String(paper.id)}`}
                      className="font-medium text-gray-900 hover:text-black"
                    >
                      {paper.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{paper.subject}</td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">
                    {new Date(paper.examDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={paper.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-600">
                    {paper._count.booklets}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-gray-600">
                    {paper._count.questions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    draft: "border-gray-300 text-gray-500",
    active: "border-gray-700 text-gray-700",
    closed: "bg-black text-white border-black",
  };

  return (
    <span className={`text-xs font-mono px-2 py-0.5 border ${styles[status] || styles.draft}`}>
      {status}
    </span>
  );
}
