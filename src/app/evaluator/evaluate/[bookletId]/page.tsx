import { notFound } from "next/navigation";
import { getBookletForEvaluation } from "@/actions/booklets";
import { EvaluationCanvasWrapper } from "@/components/evaluator/evaluation-canvas-wrapper";

export default async function EvaluatePage({ params }: { params: Promise<{ bookletId: string }> }) {
  const { bookletId } = await params;

  let booklet;
  try {
    booklet = await getBookletForEvaluation(bookletId);
  } catch {
    notFound();
  }

  if (!booklet) notFound();

  return <EvaluationCanvasWrapper booklet={booklet} />;
}
