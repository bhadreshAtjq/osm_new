"use client";

import { useState, useEffect } from "react";
import { useRouter } from "nextjs-toploader/app";
import { getEvaluators, assignEvaluator, removeEvaluatorAssignment } from "@/actions/papers";

interface EvaluatorAssignProps {
  paperId: string;
  assignments: Array<{
    id: string;
    evaluatorId: string;
    evaluator: { id: string; name: string; email: string };
  }>;
}

export function EvaluatorAssign({ paperId, assignments }: EvaluatorAssignProps) {
  const router = useRouter();
  const [evaluators, setEvaluators] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getEvaluators().then(setEvaluators);
  }, []);

  async function handleAssign() {
    if (!selectedId) return;
    setLoading(true);
    try {
      await assignEvaluator(paperId, selectedId);
      setSelectedId("");
      router.refresh();
    } catch {
      alert("Failed to assign evaluator");
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(evaluatorId: string) {
    if (!confirm("Remove this evaluator?")) return;
    await removeEvaluatorAssignment(paperId, evaluatorId);
    router.refresh();
  }

  const assignedIds = assignments.map((a) => a.evaluatorId);
  const available = evaluators.filter((e) => !assignedIds.includes(e.id));

  return (
    <div>
      <div className="border border-gray-200 p-4 mb-6">
        <p className="text-sm font-medium text-gray-800 mb-3">Assign evaluator</p>
        <div className="flex gap-3">
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}
            className="flex-1 border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 bg-white">
            <option value="">Select evaluator...</option>
            {available.map((e) => (
              <option key={e.id} value={e.id}>{e.name} ({e.email})</option>
            ))}
          </select>
          <button onClick={handleAssign} disabled={!selectedId || loading}
            className="bg-black text-white px-4 py-2 text-sm font-medium disabled:opacity-50">
            {loading ? "Assigning..." : "Assign"}
          </button>
        </div>
      </div>
      {assignments.length > 0 && (
        <div className="border border-gray-200">
          <div className="border-b border-gray-200 bg-gray-50 px-4 py-2">
            <p className="text-xs font-medium text-gray-600">Assigned evaluators</p>
          </div>
          {assignments.map((a) => (
            <div key={a.id} className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-800">{a.evaluator.name}</p>
                <p className="text-xs text-gray-500">{a.evaluator.email}</p>
              </div>
              <button onClick={() => handleRemove(a.evaluatorId)}
                className="text-xs text-gray-400 hover:text-gray-800">Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
