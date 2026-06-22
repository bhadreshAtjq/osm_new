"use client";

import { useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import Link from "next/link";
import { QuestionBuilder } from "./question-builder";
import { BookletUploadForm } from "./booklet-upload-form";
import { EvaluatorAssign } from "./evaluator-assign";
import { savePaperDocument, updatePaperStatus } from "@/actions/papers";

interface PaperDetailClientProps {
  paper: any;
}

type Tab = "overview" | "documents" | "questions" | "booklets" | "assign";

export function PaperDetailClient({ paper }: PaperDetailClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [uploading, setUploading] = useState<string | null>(null);

  const tabs: { key: Tab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "documents", label: "Documents" },
    { key: "questions", label: "Questions" },
    { key: "booklets", label: "Booklets" },
    { key: "assign", label: "Assign" },
  ];

  async function handleDocUpload(docType: "question_paper" | "answer_key", file: File) {
    setUploading(docType);
    try {
      const key = `papers/${paper.id}/${docType === "question_paper" ? "question_paper" : "answer_key"}.pdf`;
      const formData = new FormData();
      formData.append("file", file);
      formData.append("key", key);

      const res = await fetch("/api/upload-pdf", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");

      const { storagePath } = await res.json();
      await savePaperDocument(paper.id, docType, storagePath);
      router.refresh();
    } catch (err) {
      console.error(err);
      alert("Upload failed. Try again.");
    } finally {
      setUploading(null);
    }
  }

  async function handleStatusChange(status: "draft" | "active" | "closed") {
    await updatePaperStatus(paper.id, status);
    router.refresh();
  }

  const qpDoc = paper.documents.find((d: any) => d.docType === "question_paper");
  const akDoc = paper.documents.find((d: any) => d.docType === "answer_key");

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-black">{paper.title}</h1>
            <StatusBadge status={paper.status} />
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {paper.subject} · {new Date(paper.examDate).toLocaleDateString()}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/admin/papers/${paper.id}/results`}
            className="border border-gray-300 text-gray-800 px-4 py-2 text-sm hover:bg-gray-50 transition-colors"
          >
            Results
          </Link>
          {paper.status === "draft" && (
            <button
              onClick={() => handleStatusChange("active")}
              className="bg-black text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 transition-colors"
            >
              Activate
            </button>
          )}
          {paper.status === "active" && (
            <button
              onClick={() => handleStatusChange("closed")}
              className="border border-gray-800 text-gray-800 px-4 py-2 text-sm hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <div className="flex gap-0">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key
                  ? "border-black text-black"
                  : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Questions" value={paper.questions.length} />
          <StatCard label="Booklets" value={paper.booklets.length} />
          <StatCard label="Evaluators" value={paper.assignments.length} />
        </div>
      )}

      {activeTab === "documents" && (
        <div className="space-y-4">
          <DocumentUpload
            label="Question Paper"
            docType="question_paper"
            existing={qpDoc}
            uploading={uploading === "question_paper"}
            onUpload={(f) => handleDocUpload("question_paper", f)}
          />
          <DocumentUpload
            label="Answer Key"
            docType="answer_key"
            existing={akDoc}
            uploading={uploading === "answer_key"}
            onUpload={(f) => handleDocUpload("answer_key", f)}
          />
        </div>
      )}

      {activeTab === "questions" && (
        <QuestionBuilder paperId={paper.id} existingQuestions={paper.questions} />
      )}

      {activeTab === "booklets" && (
        <BookletUploadForm paperId={paper.id} booklets={paper.booklets} />
      )}

      {activeTab === "assign" && (
        <EvaluatorAssign paperId={paper.id} assignments={paper.assignments} />
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="border border-gray-200 px-4 py-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-semibold text-black mt-1 font-mono">{value}</p>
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

function DocumentUpload({
  label,
  docType,
  existing,
  uploading,
  onUpload,
}: {
  label: string;
  docType: string;
  existing: any;
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  return (
    <div className="border border-gray-200 px-4 py-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-800">{label}</p>
          {existing ? (
            <p className="text-xs text-gray-500 mt-0.5">
              Uploaded · <span className="font-mono">{existing.storagePath.split("/").pop()}</span>
            </p>
          ) : (
            <p className="text-xs text-gray-400 mt-0.5">Not uploaded</p>
          )}
        </div>
        <label className={`cursor-pointer text-sm px-3 py-1.5 transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""
          } ${existing ? "border border-gray-300 text-gray-800 hover:bg-gray-50" : "bg-black text-white hover:bg-gray-800"}`}>
          {uploading ? "Uploading..." : existing ? "Replace" : "Upload"}
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
            }}
          />
        </label>
      </div>
    </div>
  );
}
