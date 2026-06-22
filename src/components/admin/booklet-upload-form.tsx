"use client";

import { useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import { createBooklet } from "@/actions/booklets";

interface BookletUploadFormProps {
  paperId: string;
  booklets: any[];
}

export function BookletUploadForm({ paperId, booklets }: BookletUploadFormProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [seatNumber, setSeatNumber] = useState("");

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const file = formData.get("pdf") as File;

    if (!file || file.type !== "application/pdf") {
      alert("Please select a PDF file.");
      return;
    }

    setUploading(true);
    try {
      const key = `papers/${paperId}/booklets/${Date.now()}_${file.name}`;
      const uploadFormData = new FormData();
      uploadFormData.append("file", file);
      uploadFormData.append("key", key);

      const res = await fetch("/api/upload-pdf", { method: "POST", body: uploadFormData });
      if (!res.ok) throw new Error("Upload failed");

      const { storagePath } = await res.json();
      await createBooklet({
        paperId,
        studentName,
        rollNumber,
        seatNumber,
        storagePath,
      });

      setStudentName("");
      setRollNumber("");
      setSeatNumber("");
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      console.error(err);
      alert("Failed to upload booklet.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      {/* Upload Form */}
      <form onSubmit={handleUpload} className="border border-gray-200 p-4 mb-6">
        <p className="text-sm font-medium text-gray-800 mb-3">Upload answer booklet</p>
        <div className="grid grid-cols-3 gap-3 mb-3">
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="Student name"
            required
            className="border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 transition-colors"
          />
          <input
            type="text"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="Roll number"
            required
            className="border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 transition-colors"
          />
          <input
            type="text"
            value={seatNumber}
            onChange={(e) => setSeatNumber(e.target.value)}
            placeholder="Seat number"
            required
            className="border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 transition-colors"
          />
        </div>
        <div className="flex items-center gap-3">
          <input
            type="file"
            name="pdf"
            accept="application/pdf"
            required
            className="text-sm text-gray-600 file:mr-3 file:border file:border-gray-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:text-gray-800 file:cursor-pointer hover:file:bg-gray-50"
          />
          <button
            type="submit"
            disabled={uploading}
            className="bg-black text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </div>
      </form>

      {/* Booklets Table */}
      {booklets.length > 0 && (
        <div className="border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-2 text-left font-medium text-gray-600">Code</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Student</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Roll No.</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Seat No.</th>
                <th className="px-4 py-2 text-left font-medium text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {booklets.map((b: any) => (
                <tr key={b.id} className="border-b border-gray-100">
                  <td className="px-4 py-2 font-mono text-xs text-gray-800">{b.internalCode}</td>
                  <td className="px-4 py-2 text-gray-700">{b.studentName}</td>
                  <td className="px-4 py-2 text-gray-600 font-mono text-xs">{b.rollNumber}</td>
                  <td className="px-4 py-2 text-gray-600 font-mono text-xs">{b.seatNumber}</td>
                  <td className="px-4 py-2">
                    <span className={`text-xs font-mono px-2 py-0.5 border ${
                      b.status === "evaluated" ? "bg-black text-white border-black" : "border-gray-300 text-gray-500"
                    }`}>
                      {b.status}
                    </span>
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
