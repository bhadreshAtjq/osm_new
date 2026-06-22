"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "nextjs-toploader/app";
import { saveMark, updateMark, deleteMark } from "@/actions/marks";
import { toggleBlankPage } from "@/actions/blank-pages";
import { finalizeBooklet } from "@/actions/results";
import { computeTotal } from "@/lib/marks/compute-total";
import { validateSchema } from "@/lib/marks/validate-schema";
import * as pdfjsLib from "pdfjs-dist";

// Set worker
if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

interface EvaluationCanvasProps {
  booklet: any;
}

type DocView = "booklet" | "question_paper" | "answer_key";

interface MarkData {
  id: string;
  questionId: string;
  questionNumber: string;
  awardedMarks: number;
  isNa: boolean;
  pageNumber: number;
  xPercent: number;
  yPercent: number;
}

export function EvaluationCanvas({ booklet }: EvaluationCanvasProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [docView, setDocView] = useState<DocView>("booklet");
  const [marks, setMarks] = useState<MarkData[]>(
    booklet.marks.map((m: any) => ({
      id: m.id,
      questionId: m.questionId,
      questionNumber: m.question.questionNumber,
      awardedMarks: m.awardedMarks,
      isNa: m.isNa,
      pageNumber: m.pageNumber,
      xPercent: m.xPercent,
      yPercent: m.yPercent,
    }))
  );
  const [blankPages, setBlankPages] = useState<number[]>(
    booklet.blankPages.map((bp: any) => bp.pageNumber)
  );

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    xPercent: number;
    yPercent: number;
  } | null>(null);

  // Mark popover state
  const [markPopover, setMarkPopover] = useState<{
    questionId: string;
    questionNumber: string;
    fullMarks: number;
    xPercent: number;
    yPercent: number;
    screenX: number;
    screenY: number;
  } | null>(null);

  // Dot context menu state
  const [dotMenu, setDotMenu] = useState<{
    mark: MarkData;
    x: number;
    y: number;
  } | null>(null);

  const [editPopover, setEditPopover] = useState<{
    mark: MarkData;
    fullMarks: number;
    screenX: number;
    screenY: number;
  } | null>(null);

  const [isFinalizing, setIsFinalizing] = useState(false);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [isNightMode, setIsNightMode] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);

  const isFinalized = booklet.status === "evaluated";
  const questions = booklet.paper.questions;

  // Get PDF URL based on current view
  const getPdfUrl = useCallback(() => {
    if (docView === "booklet") {
      return `/api/pdf-proxy/${booklet.storagePath}`;
    }
    const doc = booklet.paper.documents.find(
      (d: any) => d.docType === docView
    );
    return doc ? `/api/pdf-proxy/${doc.storagePath}` : null;
  }, [docView, booklet]);

  // Load PDF
  useEffect(() => {
    const url = getPdfUrl();
    if (!url) return;

    pdfjsLib.getDocument({ url }).promise.then((pdf: any) => {
      setPdfDoc(pdf);
      setTotalPages(pdf.numPages);
      setCurrentPage(1);
    }).catch(console.error);
  }, [getPdfUrl]);

  // Render page
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let activeRenderTask: any = null;

    pdfDoc.getPage(currentPage).then((page: any) => {
      if (!canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d")!;
      const container = containerRef.current!;
      const containerWidth = container.clientWidth;

      const viewport = page.getViewport({ scale: 1 });
      const targetWidth = Math.min(containerWidth - 48, 850);
      const scale = (targetWidth / viewport.width) * 1.5 * zoomMultiplier;
      const scaledViewport = page.getViewport({ scale });

      canvas.width = scaledViewport.width;
      canvas.height = scaledViewport.height;
      canvas.style.width = `${scaledViewport.width / 1.5}px`;
      canvas.style.height = `${scaledViewport.height / 1.5}px`;

      activeRenderTask = page.render({ canvasContext: ctx, viewport: scaledViewport });
      activeRenderTask.promise.catch((err: any) => {
        if (err.name !== "RenderingCancelledException" && err.message !== "Rendering cancelled") {
          console.error("PDF render task error:", err);
        }
      });
    });

    return () => {
      if (activeRenderTask) {
        activeRenderTask.cancel();
      }
    };
  }, [pdfDoc, currentPage, zoomMultiplier]);

  // Close menus on click outside
  useEffect(() => {
    function handleClick() {
      setContextMenu(null);
      setDotMenu(null);
    }
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  // Keyboard navigation and shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (e.key === "ArrowLeft") {
        setCurrentPage((prev) => Math.max(1, prev - 1));
      } else if (e.key === "ArrowRight") {
        setCurrentPage((prev) => Math.min(totalPages, prev + 1));
      } else if (e.key === "Escape") {
        setContextMenu(null);
        setMarkPopover(null);
        setDotMenu(null);
        setEditPopover(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [totalPages]);

  // Handle right-click on canvas
  function handleCanvasContextMenu(e: React.MouseEvent) {
    if (isFinalized || docView !== "booklet") return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;

    setContextMenu({ x: e.clientX, y: e.clientY, xPercent, yPercent });
    setMarkPopover(null);
    setDotMenu(null);
    setEditPopover(null);
  }

  // Select question from context menu
  function handleSelectQuestion(q: any) {
    if (!contextMenu) return;
    setContextMenu(null);
    setMarkPopover({
      questionId: q.id,
      questionNumber: q.questionNumber,
      fullMarks: q.fullMarks,
      xPercent: contextMenu.xPercent,
      yPercent: contextMenu.yPercent,
      screenX: contextMenu.x,
      screenY: contextMenu.y,
    });
  }

  // Mark as NA
  async function handleMarkNA(q: any) {
    if (!contextMenu) return;
    const tempId = `temp-${Date.now()}`;
    const xPercent = contextMenu.xPercent;
    const yPercent = contextMenu.yPercent;
    setContextMenu(null);

    // 1. Optimistic update
    setMarks((prev) => {
      const filtered = prev.filter((m) => m.questionId !== q.id);
      return [...filtered, {
        id: tempId,
        questionId: q.id,
        questionNumber: q.questionNumber,
        awardedMarks: 0,
        isNa: true,
        pageNumber: currentPage,
        xPercent,
        yPercent,
      }];
    });

    // 2. DB call in background
    try {
      const mark = await saveMark({
        bookletId: booklet.id,
        questionId: q.id,
        awardedMarks: 0,
        isNa: true,
        pageNumber: currentPage,
        xPercent,
        yPercent,
      });
      // Update tempId with realId
      setMarks((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, id: mark.id } : m))
      );
    } catch (err) {
      console.error("Failed to save NA mark:", err);
      setMarks((prev) => prev.filter((m) => m.id !== tempId));
    }
  }

  // Select marks value
  async function handleSelectMarks(value: number) {
    if (!markPopover) return;
    const tempId = `temp-${Date.now()}`;
    const { questionId, questionNumber, xPercent, yPercent } = markPopover;
    setMarkPopover(null);

    // 1. Optimistic update
    setMarks((prev) => {
      const filtered = prev.filter((m) => m.questionId !== questionId);
      return [...filtered, {
        id: tempId,
        questionId,
        questionNumber,
        awardedMarks: value,
        isNa: false,
        pageNumber: currentPage,
        xPercent,
        yPercent,
      }];
    });

    // 2. DB call in background
    try {
      const mark = await saveMark({
        bookletId: booklet.id,
        questionId,
        awardedMarks: value,
        isNa: false,
        pageNumber: currentPage,
        xPercent,
        yPercent,
      });
      // Update tempId with realId
      setMarks((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, id: mark.id } : m))
      );
    } catch (err) {
      console.error("Failed to save mark:", err);
      setMarks((prev) => prev.filter((m) => m.id !== tempId));
    }
  }

  // Dot right-click
  function handleDotContextMenu(e: React.MouseEvent, mark: MarkData) {
    if (isFinalized) return;
    e.preventDefault();
    e.stopPropagation();
    setDotMenu({ mark, x: e.clientX, y: e.clientY });
    setContextMenu(null);
  }

  // Edit mark
  function handleEditMark(mark: MarkData, x: number, y: number) {
    const q = questions.find((q: any) => q.id === mark.questionId);
    setDotMenu(null);
    setEditPopover({
      mark,
      fullMarks: q?.fullMarks || 10,
      screenX: x,
      screenY: y,
    });
  }

  // Update mark value
  async function handleUpdateMark(value: number) {
    if (!editPopover) return;
    const originalMark = editPopover.mark;
    setEditPopover(null);

    // 1. Optimistic update
    setMarks((prev) =>
      prev.map((m) => m.id === originalMark.id ? { ...m, awardedMarks: value, isNa: false } : m)
    );

    // 2. DB call in background
    try {
      await updateMark(originalMark.id, value, false);
    } catch (err) {
      console.error("Failed to update mark:", err);
      setMarks((prev) =>
        prev.map((m) => m.id === originalMark.id ? originalMark : m)
      );
    }
  }

  // Delete mark
  async function handleDeleteMark(markId: string) {
    const originalMarks = [...marks];
    setDotMenu(null);

    // 1. Optimistic update
    setMarks((prev) => prev.filter((m) => m.id !== markId));

    // 2. DB call in background
    try {
      await deleteMark(markId);
    } catch (err) {
      console.error("Failed to delete mark:", err);
      setMarks(originalMarks);
    }
  }

  // Toggle blank page
  async function handleBlankPage() {
    setContextMenu(null);
    const wasBlank = blankPages.includes(currentPage);

    // 1. Optimistic update
    setBlankPages((prev) =>
      prev.includes(currentPage)
        ? prev.filter((p) => p !== currentPage)
        : [...prev, currentPage]
    );

    // 2. DB call in background
    try {
      await toggleBlankPage(booklet.id, currentPage);
    } catch (err) {
      console.error("Failed to toggle blank page:", err);
      setBlankPages((prev) =>
        wasBlank
          ? prev.includes(currentPage) ? prev : [...prev, currentPage]
          : prev.filter((p) => p !== currentPage)
      );
    }
  }

  // Submit & finalize
  async function handleFinalize() {
    const errors = validateSchema(questions, marks);
    const warnings = errors.filter((e) => e.type === "conflict");
    const blockers = errors.filter((e) => e.type !== "conflict");

    if (blockers.length > 0) {
      alert("Cannot submit:\n\n" + blockers.map((e) => e.message).join("\n"));
      return;
    }

    if (warnings.length > 0) {
      const proceed = confirm(
        "Warnings:\n\n" + warnings.map((e) => e.message).join("\n") + "\n\nProceed anyway?"
      );
      if (!proceed) return;
    }

    if (!confirm("Finalize this booklet? This action cannot be undone.")) return;

    setIsFinalizing(true);
    try {
      await finalizeBooklet(booklet.id);
      router.push("/evaluator/queue?finalized=true");
      router.refresh();
    } catch (err) {
      console.error("Failed to finalize booklet:", err);
      alert("Error finalizing booklet. Please try again.");
      setIsFinalizing(false);
    }
  }

  // Compute current total
  const total = computeTotal(questions, marks);
  const maxMarks = questions
    .filter((q: any) => q.choiceType === "none")
    .reduce((s: number, q: any) => s + q.fullMarks, 0);

  const pageMarks = marks.filter((m) => m.pageNumber === currentPage);
  const isBlank = blankPages.includes(currentPage);

  // Progress tracker calculations
  const totalQuestionsToEvaluate = questions.length;
  const evaluatedQuestionsCount = questions.filter((q: any) =>
    marks.some((m) => m.questionId === q.id)
  ).length;
  const progressPercentage = totalQuestionsToEvaluate > 0
    ? Math.round((evaluatedQuestionsCount / totalQuestionsToEvaluate) * 100)
    : 0;

  // Generate mark chips for popover
  function renderMarkChips(fullMarks: number, onSelect: (v: number) => void) {
    const values: number[] = [];
    for (let i = 0; i <= fullMarks; i += 0.5) {
      values.push(i);
    }
    return (
      <div className="flex flex-wrap gap-1 max-w-[280px]">
        {values.map((v) => (
          <button key={v} onClick={() => onSelect(v)}
            className="border border-gray-200 text-gray-700 text-xs px-2 py-1 cursor-pointer hover:border-gray-700 hover:text-gray-900 transition-colors">
            {v}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white w-full relative">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 h-10 border-b border-gray-200 bg-white z-20 flex items-center px-4 gap-4">
        <span className="text-sm font-semibold text-black">OSM</span>
        <span className="text-xs text-gray-300">|</span>
        <span className="text-xs font-mono text-gray-600">{booklet.internalCode}</span>
        <span className="text-xs text-gray-300">|</span>
        <span className="text-xs text-gray-500">{booklet.paper.title}</span>
        <div className="ml-auto flex items-center gap-3">
          {isFinalized && (
            <span className="text-xs font-mono px-2 py-0.5 bg-black text-white border border-black">evaluated</span>
          )}
          <button onClick={() => router.push("/evaluator/queue")}
            className="text-xs text-gray-500 hover:text-black">
            ← Back to queue
          </button>
        </div>
      </div>

      {/* Left Panel */}
      <div className="w-[280px] border-r border-gray-200 bg-white flex flex-col mt-10 overflow-y-auto">
        {/* Progress Tracker */}
        <div className="border-b border-gray-200 p-4 bg-gray-50/50">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Progress</span>
            <span className="text-xs font-mono font-bold text-black bg-gray-100 px-1.5 py-0.5 rounded">{progressPercentage}%</span>
          </div>
          <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-black h-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <p className="text-[11px] text-gray-500 mt-2 font-mono">
            {evaluatedQuestionsCount} of {totalQuestionsToEvaluate} marked
          </p>
        </div>

        {/* Question Tracker */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-2 bg-gray-50/30 border-b border-gray-200">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Questions</p>
          </div>
          {questions.map((q: any) => {
            const mark = marks.find((m) => m.questionId === q.id);
            const choiceLabel = q.choiceType === "or" ? "OR" : q.choiceType === "any_n" ? `×${q.choiceN}` : "";

            return (
              <div key={q.id} className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${mark ? "bg-emerald-500 shadow-sm" : "bg-amber-400"}`} />
                  <span className="text-sm font-semibold text-gray-900">{q.questionNumber}</span>
                  {choiceLabel && (
                    <span className="text-[9px] font-mono font-semibold bg-gray-100 text-gray-500 px-1 py-0.5 rounded uppercase tracking-wide">
                      {choiceLabel}
                    </span>
                  )}
                </div>
                <span className={`text-sm font-mono font-semibold ${
                  mark?.isNa ? "line-through text-gray-400" :
                  mark ? "text-black" : "text-gray-300"
                }`}>
                  {mark?.isNa ? "NA" : mark ? `${mark.awardedMarks}` : "—"} <span className="text-gray-400 font-normal">/ {q.fullMarks}</span>
                </span>
              </div>
            );
          })}
        </div>

        {/* Total */}
        <div className="border-t border-gray-200 px-3 py-3">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-600">Total</span>
            <span className="text-lg font-mono font-semibold text-black">{total}</span>
          </div>
        </div>

        {/* Doc Toggle */}
        <div className="border-t border-gray-200 px-3 py-3 space-y-1">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">View</p>
          {(["booklet", "question_paper", "answer_key"] as DocView[]).map((view) => {
            const labels: Record<DocView, string> = {
              booklet: "Answer Booklet",
              question_paper: "Question Paper",
              answer_key: "Answer Key",
            };
            const hasDoc = view === "booklet" || booklet.paper.documents.some((d: any) => d.docType === view);
            return (
              <button key={view} onClick={() => hasDoc && setDocView(view)} disabled={!hasDoc}
                className={`block w-full text-left px-3 py-1.5 text-sm transition-colors ${
                  docView === view ? "bg-gray-100 text-black font-medium" : hasDoc ? "text-gray-600 hover:bg-gray-50" : "text-gray-300 cursor-not-allowed"
                }`}>
                {labels[view]}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="border-t border-gray-200 px-3 py-3 space-y-2">
          {!isFinalized ? (
            <>
              <button onClick={handleFinalize} disabled={isFinalizing}
                className="w-full bg-black text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                {isFinalizing ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Finalizing...
                  </>
                ) : (
                  "Submit & Finalize"
                )}
              </button>
              <button onClick={() => {
                router.push("/evaluator/queue");
                router.refresh();
              }}
                className="w-full border border-gray-300 bg-white text-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                Save &amp; Exit
              </button>
            </>
          ) : (
            <button onClick={() => {
              router.push("/evaluator/queue");
              router.refresh();
            }}
              className="w-full border border-gray-300 bg-white text-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
              Close Canvas
            </button>
          )}
        </div>
      </div>

      {/* Right Panel - Canvas */}
      <div className="flex-1 flex flex-col mt-10 bg-gray-50">
        <div ref={containerRef} className="flex-1 overflow-auto relative"
          onContextMenu={handleCanvasContextMenu}>
          <div className="flex justify-center py-4 min-h-full">
            <div className="relative">
              <canvas ref={canvasRef} className="bg-white border border-gray-200 transition-all duration-200"
                style={{ filter: isNightMode ? "invert(1) hue-rotate(180deg)" : "none" }} />

              {/* Annotations (only on booklet view) */}
              {docView === "booklet" && pageMarks.map((mark) => (
                <div key={mark.id}
                  className={`absolute cursor-pointer flex items-center justify-center border-2 transition-colors ${
                    mark.isNa
                      ? "w-10 h-6 border-gray-400 bg-white text-gray-600 text-xs rounded"
                      : "w-8 h-8 rounded-full bg-black text-white text-xs border-white"
                  }`}
                  style={{
                    left: `${mark.xPercent}%`,
                    top: `${mark.yPercent}%`,
                    transform: "translate(-50%, -50%)",
                    zIndex: 10,
                  }}
                  onContextMenu={(e) => handleDotContextMenu(e, mark)}
                  title={`${mark.questionNumber}: ${mark.isNa ? "NA" : mark.awardedMarks}`}
                >
                  {mark.isNa ? "NA" : mark.awardedMarks}
                </div>
              ))}

              {/* Blank page stamp */}
              {docView === "booklet" && isBlank && (
                <div className="absolute inset-0 bg-gray-100/60 border-2 border-dashed border-gray-300 flex items-center justify-center z-5">
                  <span className="text-gray-400 font-mono text-sm tracking-widest">BLANK</span>
                </div>
              )}
            </div>
          </div>

          {/* Floating Controls Toolbar */}
          <div className="absolute bottom-4 right-4 z-30 flex items-center gap-1 bg-white border border-gray-200 shadow-sm p-1 rounded-sm">
            <button
              onClick={() => setZoomMultiplier((z) => Math.max(0.5, z - 0.1))}
              title="Zoom Out"
              className="p-1.5 text-gray-500 hover:text-black hover:bg-gray-50 transition-colors text-xs font-mono font-bold cursor-pointer"
            >
              A-
            </button>
            <button
              onClick={() => setZoomMultiplier(1)}
              title="Reset Zoom"
              className="px-2 py-1 text-gray-700 hover:text-black hover:bg-gray-50 transition-colors text-xs font-mono font-bold border-x border-gray-100 cursor-pointer"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              onClick={() => setZoomMultiplier((z) => Math.min(2.5, z + 0.1))}
              title="Zoom In"
              className="p-1.5 text-gray-500 hover:text-black hover:bg-gray-50 transition-colors text-xs font-mono font-bold cursor-pointer"
            >
              A+
            </button>
            <span className="h-4 w-[1px] bg-gray-200 mx-1" />
            <button
              onClick={() => setIsNightMode((n) => !n)}
              title="Toggle Night Mode"
              className={`px-2 py-1 text-xs font-medium transition-colors cursor-pointer rounded-sm ${
                isNightMode ? "text-yellow-600 bg-yellow-50" : "text-gray-500 hover:text-black hover:bg-gray-50"
              }`}
            >
              {isNightMode ? "☀ Light" : "☾ Dark"}
            </button>
            <span className="h-4 w-[1px] bg-gray-200 mx-1" />
            <button
              onClick={() => setShowShortcutsHelp(true)}
              title="Keyboard Shortcuts"
              className="px-2 py-1 text-xs text-gray-500 hover:text-black hover:bg-gray-50 transition-colors font-medium cursor-pointer"
            >
              Shortcuts (?)
            </button>
          </div>
        </div>

        {/* Page navigation */}
        <div className="h-10 border-t border-gray-200 bg-white flex items-center justify-center gap-4 px-4">
          <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="text-sm text-gray-600 hover:text-black disabled:text-gray-300">
            ‹ Prev
          </button>
          <span className="text-sm font-mono text-gray-700">
            {currentPage} / {totalPages}
          </span>
          <button onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            className="text-sm text-gray-600 hover:text-black disabled:text-gray-300">
            Next ›
          </button>
          {docView === "booklet" && !isFinalized && (
            <>
              <span className="text-gray-200">|</span>
              <button onClick={handleBlankPage}
                className={`text-xs px-2 py-1 border transition-colors ${
                  isBlank ? "bg-gray-800 text-white border-gray-800" : "border-gray-300 text-gray-600 hover:bg-gray-50"
                }`}>
                {isBlank ? "Unmark blank" : "Mark blank"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div className="fixed bg-white border border-gray-200 z-50 min-w-[200px] py-1"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}>
          <p className="px-3 py-1.5 text-xs font-medium text-gray-400 uppercase">Select question</p>
          <div className="border-t border-gray-100 my-1" />
          {questions.map((q: any) => {
            const choiceLabel = q.choiceType === "or" ? " [OR]" : q.choiceType === "any_n" ? ` [ANY ${q.choiceN}]` : "";
            return (
              <button key={q.id} onClick={() => handleSelectQuestion(q)}
                className="block w-full text-left px-3 py-2 text-sm cursor-pointer hover:bg-gray-50">
                {q.questionNumber}{choiceLabel} <span className="text-gray-400 ml-1">(Full: {q.fullMarks})</span>
              </button>
            );
          })}
          <div className="border-t border-gray-100 my-1" />
          {questions.map((q: any) => (
            <button key={`na-${q.id}`} onClick={() => handleMarkNA(q)}
              className="block w-full text-left px-3 py-2 text-sm text-gray-500 cursor-pointer hover:bg-gray-50">
              {q.questionNumber} — NA
            </button>
          )).slice(0, 0) /* Only show the NA option below */}
          <button onClick={() => {
            const q = questions[0]; // Will show NA submenu
            setContextMenu(null);
            // Show a simplified NA menu
          }}
            className="block w-full text-left px-3 py-2 text-sm text-gray-500 cursor-pointer hover:bg-gray-50"
            style={{ display: "none" }}>
            NA — Not Attempted
          </button>
          <div className="border-t border-gray-100 my-1" />
          <button onClick={handleBlankPage}
            className="block w-full text-left px-3 py-2 text-sm text-gray-500 cursor-pointer hover:bg-gray-50">
            {isBlank ? "Remove blank stamp" : "BLANK PAGE — Mark as blank"}
          </button>
        </div>
      )}

      {/* Mark Popover */}
      {markPopover && (
        <div className="fixed bg-white border border-gray-200 z-50 p-3"
          style={{ left: Math.min(markPopover.screenX, window.innerWidth - 320), top: markPopover.screenY }}
          onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-800">
              {markPopover.questionNumber} — Marks (max {markPopover.fullMarks})
            </p>
            <button onClick={() => setMarkPopover(null)} className="text-gray-400 hover:text-black text-xs">✕</button>
          </div>
          {renderMarkChips(markPopover.fullMarks, handleSelectMarks)}
        </div>
      )}

      {/* Dot Context Menu */}
      {dotMenu && (
        <div className="fixed bg-white border border-gray-200 z-50 min-w-[160px] py-1"
          style={{ left: dotMenu.x, top: dotMenu.y }}
          onClick={(e) => e.stopPropagation()}>
          <button onClick={() => handleEditMark(dotMenu.mark, dotMenu.x, dotMenu.y)}
            className="block w-full text-left px-3 py-2 text-sm cursor-pointer hover:bg-gray-50">
            Change marks
          </button>
          <button onClick={() => handleDeleteMark(dotMenu.mark.id)}
            className="block w-full text-left px-3 py-2 text-sm text-gray-500 cursor-pointer hover:bg-gray-50">
            Delete mark
          </button>
        </div>
      )}

      {/* Edit Popover */}
      {editPopover && (
        <div className="fixed bg-white border border-gray-200 z-50 p-3"
          style={{ left: Math.min(editPopover.screenX, window.innerWidth - 320), top: editPopover.screenY }}
          onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-800">
              Change marks (max {editPopover.fullMarks})
            </p>
            <button onClick={() => setEditPopover(null)} className="text-gray-400 hover:text-black text-xs">✕</button>
          </div>
          {renderMarkChips(editPopover.fullMarks, handleUpdateMark)}
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcutsHelp && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setShowShortcutsHelp(false)}>
          <div className="bg-white border border-gray-200 max-w-sm w-full p-6 shadow-md"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
              <h3 className="text-sm font-semibold text-black">Keyboard Shortcuts</h3>
              <button onClick={() => setShowShortcutsHelp(false)} className="text-gray-400 hover:text-black text-xs cursor-pointer">✕</button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Next Page</span>
                <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-200 font-mono text-[10px] rounded">➔ (Right Arrow)</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Previous Page</span>
                <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 font-mono text-[10px] rounded">← (Left Arrow)</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Close Popovers / Menus</span>
                <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 font-mono text-[10px] rounded">Esc</kbd>
              </div>
            </div>
            <button onClick={() => setShowShortcutsHelp(false)}
              className="mt-6 w-full bg-black text-white py-2 text-xs font-medium hover:bg-gray-800 transition-colors cursor-pointer">
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
