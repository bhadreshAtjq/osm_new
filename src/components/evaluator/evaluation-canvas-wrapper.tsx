"use client";

import dynamic from "next/dynamic";

const EvaluationCanvas = dynamic(
  () => import("./evaluation-canvas").then((mod) => mod.EvaluationCanvas),
  { ssr: false }
);

interface EvaluationCanvasWrapperProps {
  booklet: any;
}

export function EvaluationCanvasWrapper({ booklet }: EvaluationCanvasWrapperProps) {
  return <EvaluationCanvas booklet={booklet} />;
}
