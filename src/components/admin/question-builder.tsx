"use client";

import { useState } from "react";
import { saveQuestions } from "@/actions/papers";

interface QuestionRow {
  id: string;
  questionNumber: string;
  fullMarks: number;
  choiceType: "none" | "or" | "any_n";
  choiceGroup: string;
  choiceN: number;
}

interface QuestionBuilderProps {
  paperId: string;
  existingQuestions: any[];
}

export function QuestionBuilder({ paperId, existingQuestions }: QuestionBuilderProps) {
  const [questions, setQuestions] = useState<QuestionRow[]>(
    existingQuestions.length > 0
      ? existingQuestions.map((q) => ({
          id: q.id,
          questionNumber: q.questionNumber,
          fullMarks: q.fullMarks,
          choiceType: q.choiceType,
          choiceGroup: q.choiceGroup || "",
          choiceN: q.choiceN || 1,
        }))
      : [createEmptyRow()]
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function createEmptyRow(): QuestionRow {
    return {
      id: crypto.randomUUID(),
      questionNumber: "",
      fullMarks: 0,
      choiceType: "none",
      choiceGroup: "",
      choiceN: 1,
    };
  }

  function addRow() {
    setQuestions([...questions, createEmptyRow()]);
    setSaved(false);
  }

  function removeRow(id: string) {
    setQuestions(questions.filter((q) => q.id !== id));
    setSaved(false);
  }

  function updateRow(id: string, field: keyof QuestionRow, value: any) {
    setQuestions(
      questions.map((q) => (q.id === id ? { ...q, [field]: value } : q))
    );
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveQuestions(
        paperId,
        questions.map((q, i) => ({
          questionNumber: q.questionNumber,
          fullMarks: q.fullMarks,
          choiceType: q.choiceType,
          choiceGroup: q.choiceType !== "none" ? q.choiceGroup : null,
          choiceN: q.choiceType === "any_n" ? q.choiceN : null,
          displayOrder: i + 1,
        }))
      );
      setSaved(true);
    } catch (err) {
      alert("Failed to save questions");
    } finally {
      setSaving(false);
    }
  }

  // Compute totals
  const totalFullMarks = questions.reduce((sum, q) => sum + (q.fullMarks || 0), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">
          {questions.length} question{questions.length !== 1 ? "s" : ""} · Total: <span className="font-mono font-medium text-gray-800">{totalFullMarks}</span> marks
        </p>
        <div className="flex gap-2">
          <button
            onClick={addRow}
            className="border border-gray-300 text-gray-800 px-3 py-1.5 text-sm hover:bg-gray-50 transition-colors"
          >
            + Add question
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-black text-white px-4 py-1.5 text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving..." : saved ? "Saved ✓" : "Save schema"}
          </button>
        </div>
      </div>

      <div className="border border-gray-200">
        {/* Header */}
        <div className="grid grid-cols-[1fr_80px_120px_1fr_80px_40px] gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2">
          <span className="text-xs font-medium text-gray-600">Question #</span>
          <span className="text-xs font-medium text-gray-600">Full marks</span>
          <span className="text-xs font-medium text-gray-600">Choice type</span>
          <span className="text-xs font-medium text-gray-600">Group</span>
          <span className="text-xs font-medium text-gray-600">N</span>
          <span></span>
        </div>

        {/* Rows */}
        {questions.map((q) => (
          <div
            key={q.id}
            className="grid grid-cols-[1fr_80px_120px_1fr_80px_40px] gap-2 items-center border-b border-gray-100 px-3 py-1.5"
          >
            <input
              type="text"
              value={q.questionNumber}
              onChange={(e) => updateRow(q.id, "questionNumber", e.target.value)}
              placeholder="Q1"
              className="border border-gray-200 px-2 py-1 text-sm outline-none focus:border-gray-400 transition-colors"
            />
            <input
              type="number"
              value={q.fullMarks || ""}
              onChange={(e) => updateRow(q.id, "fullMarks", Number(e.target.value))}
              step="0.5"
              min="0"
              className="border border-gray-200 px-2 py-1 text-sm font-mono outline-none focus:border-gray-400 transition-colors"
            />
            <select
              value={q.choiceType}
              onChange={(e) => updateRow(q.id, "choiceType", e.target.value)}
              className="border border-gray-200 px-2 py-1 text-sm outline-none focus:border-gray-400 bg-white transition-colors"
            >
              <option value="none">None</option>
              <option value="or">OR</option>
              <option value="any_n">ANY N</option>
            </select>
            <input
              type="text"
              value={q.choiceGroup}
              onChange={(e) => updateRow(q.id, "choiceGroup", e.target.value)}
              disabled={q.choiceType === "none"}
              placeholder={q.choiceType !== "none" ? "Group name" : "—"}
              className="border border-gray-200 px-2 py-1 text-sm outline-none focus:border-gray-400 disabled:bg-gray-50 disabled:text-gray-300 transition-colors"
            />
            <input
              type="number"
              value={q.choiceType === "any_n" ? q.choiceN : ""}
              onChange={(e) => updateRow(q.id, "choiceN", Number(e.target.value))}
              disabled={q.choiceType !== "any_n"}
              min="1"
              placeholder="—"
              className="border border-gray-200 px-2 py-1 text-sm font-mono outline-none focus:border-gray-400 disabled:bg-gray-50 disabled:text-gray-300 transition-colors"
            />
            <button
              onClick={() => removeRow(q.id)}
              className="text-gray-400 hover:text-gray-800 text-sm transition-colors"
              title="Remove"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
