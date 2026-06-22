import { notFound } from "next/navigation";
import { getPaper } from "@/actions/papers";
import { ResultsTable } from "@/components/admin/results-table";
import { getResults } from "@/actions/results";

export default async function ResultsPage({ params }: { params: Promise<{ paperId: string }> }) {
  const { paperId } = await params;
  const paper = await getPaper(paperId);

  if (!paper) notFound();

  const results = await getResults(paperId);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-black">{paper.title} — Results</h1>
        <p className="text-sm text-gray-500 mt-1">{paper.subject}</p>
      </div>

      <ResultsTable paperId={paperId} paperTitle={paper.title} results={results} />
    </div>
  );
}
