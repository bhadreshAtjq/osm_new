import { notFound } from "next/navigation";
import { getPaper } from "@/actions/papers";
import { PaperDetailClient } from "@/components/admin/paper-detail-client";

export default async function PaperDetailPage({ params }: { params: Promise<{ paperId: string }> }) {
  const { paperId } = await params;
  const paper = await getPaper(paperId);

  if (!paper) {
    notFound();
  }

  return <PaperDetailClient paper={paper} />;
}
