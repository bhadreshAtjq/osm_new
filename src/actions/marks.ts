"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function saveMark(data: {
  bookletId: string;
  questionId: string;
  awardedMarks: number;
  isNa: boolean;
  pageNumber: number;
  xPercent: number;
  yPercent: number;
}) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  // Verify evaluator has access
  if (session.user.role === "evaluator") {
    const booklet = await prisma.booklet.findUnique({
      where: { id: data.bookletId },
    });
    if (!booklet || booklet.assignedTo !== session.user.id) {
      throw new Error("Forbidden");
    }
    if (booklet.status === "evaluated") {
      throw new Error("Booklet is already finalized");
    }
  }

  // Check if a mark already exists for this question in this booklet
  const existingMark = await prisma.mark.findFirst({
    where: {
      bookletId: data.bookletId,
      questionId: data.questionId,
    },
  });

  if (existingMark) {
    // Update existing mark
    return prisma.mark.update({
      where: { id: existingMark.id },
      data: {
        awardedMarks: data.awardedMarks,
        isNa: data.isNa,
        pageNumber: data.pageNumber,
        xPercent: data.xPercent,
        yPercent: data.yPercent,
      },
    });
  }

  // Create new mark
  const mark = await prisma.mark.create({
    data: {
      bookletId: data.bookletId,
      questionId: data.questionId,
      awardedMarks: data.awardedMarks,
      isNa: data.isNa,
      pageNumber: data.pageNumber,
      xPercent: data.xPercent,
      yPercent: data.yPercent,
    },
  });

  // Update booklet status to in_progress if pending
  await prisma.booklet.updateMany({
    where: { id: data.bookletId, status: "pending" },
    data: { status: "in_progress" },
  });

  return mark;
}

export async function updateMark(markId: string, awardedMarks: number, isNa: boolean) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const mark = await prisma.mark.findUnique({
    where: { id: markId },
    include: { booklet: true },
  });

  if (!mark) throw new Error("Mark not found");

  if (session.user.role === "evaluator" && mark.booklet.assignedTo !== session.user.id) {
    throw new Error("Forbidden");
  }

  return prisma.mark.update({
    where: { id: markId },
    data: { awardedMarks, isNa },
  });
}

export async function deleteMark(markId: string) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const mark = await prisma.mark.findUnique({
    where: { id: markId },
    include: { booklet: true },
  });

  if (!mark) throw new Error("Mark not found");

  if (session.user.role === "evaluator" && mark.booklet.assignedTo !== session.user.id) {
    throw new Error("Forbidden");
  }

  await prisma.mark.delete({ where: { id: markId } });
}

export async function getMarksForBooklet(bookletId: string) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  return prisma.mark.findMany({
    where: { bookletId },
    include: { question: true },
  });
}
