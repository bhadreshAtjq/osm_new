"use client";

import { useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import { createPaper } from "@/actions/papers";

export default function NewPaperPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const title = formData.get("title") as string;
    const subject = formData.get("subject") as string;
    const examDate = formData.get("examDate") as string;

    try {
      const paper = await createPaper({ title, subject, examDate });
      router.push(`/admin/papers/${paper.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create paper");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold text-black mb-1">Create paper</h1>
      <p className="text-sm text-gray-500 mb-6">Set up a new examination paper</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-800">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            className="w-full border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900 transition-colors"
            placeholder="e.g. Mathematics Final Exam"
          />
        </div>

        <div>
          <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">
            Subject
          </label>
          <input
            id="subject"
            name="subject"
            type="text"
            required
            className="w-full border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900 transition-colors"
            placeholder="e.g. Mathematics"
          />
        </div>

        <div>
          <label htmlFor="examDate" className="block text-sm font-medium text-gray-700 mb-1">
            Exam date
          </label>
          <input
            id="examDate"
            name="examDate"
            type="date"
            required
            className="w-full border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-900 transition-colors"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="bg-black text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {loading ? "Creating..." : "Create paper"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="border border-gray-300 text-gray-800 px-4 py-2 text-sm hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
