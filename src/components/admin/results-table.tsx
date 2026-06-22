"use client";

import { exportResultsCSV } from "@/actions/results";

interface ResultsTableProps {
  paperId: string;
  paperTitle: string;
  results: Array<{
    id: string;
    internalCode: string;
    studentName: string;
    rollNumber: string;
    seatNumber: string;
    status: string;
    totalMarks: number | null;
    evaluatedAt: Date | null;
  }>;
}

export function ResultsTable({ paperId, paperTitle, results }: ResultsTableProps) {
  async function handleExport() {
    const { csv, filename } = await exportResultsCSV(paperId);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button onClick={handleExport}
          className="border border-gray-300 text-gray-800 px-4 py-2 text-sm hover:bg-gray-50">
          Export CSV
        </button>
      </div>

      {results.length === 0 ? (
        <div className="border border-gray-200 px-6 py-12 text-center">
          <p className="text-sm text-gray-500">No booklets yet.</p>
        </div>
      ) : (
        <div className="border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-2 text-left font-medium text-gray-600">Code</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Student</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Roll No.</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Seat No.</th>
                <th className="px-4 py-2 text-right font-medium text-gray-600">Total</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className="border-b border-gray-100">
                  <td className="px-4 py-2 font-mono text-xs">{r.internalCode}</td>
                  <td className="px-4 py-2">{r.studentName}</td>
                  <td className="px-4 py-2 font-mono text-xs">{r.rollNumber}</td>
                  <td className="px-4 py-2 font-mono text-xs">{r.seatNumber}</td>
                  <td className="px-4 py-2 text-right font-mono font-medium">
                    {r.totalMarks !== null ? r.totalMarks : "—"}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`text-xs font-mono px-2 py-0.5 border ${
                      r.status === "evaluated" ? "bg-black text-white border-black" : "border-gray-300 text-gray-500"
                    }`}>{r.status}</span>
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
