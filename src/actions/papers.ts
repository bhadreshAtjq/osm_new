"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function createPaper(data: {
  title: string;
  subject: string;
  examDate: string;
}) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const paper = await prisma.paper.create({
    data: {
      title: data.title,
      subject: data.subject,
      examDate: new Date(data.examDate),
      createdBy: session.user.id,
    },
  });

  revalidatePath("/admin/papers");
  return paper;
}

export async function getPapers() {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  return prisma.paper.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          booklets: true,
          questions: true,
          assignments: true,
        },
      },
    },
  });
}

export async function getPaper(id: string) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const paper = await prisma.paper.findUnique({
    where: { id },
    include: {
      documents: true,
      questions: { orderBy: { displayOrder: "asc" } },
      booklets: {
        select: {
          id: true,
          internalCode: true,
          studentName: session.user.role === "admin" ? true : false,
          rollNumber: session.user.role === "admin" ? true : false,
          seatNumber: session.user.role === "admin" ? true : false,
          status: true,
          totalMarks: true,
          assignedTo: true,
          storagePath: true,
          createdAt: true,
          evaluatedAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
      assignments: {
        include: {
          evaluator: {
            select: { id: true, name: true, email: true },
          },
        },
      },
    },
  });

  return paper;
}

export async function updatePaperStatus(id: string, status: "draft" | "active" | "closed") {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  await prisma.paper.update({
    where: { id },
    data: { status },
  });

  revalidatePath(`/admin/papers/${id}`);
}

export async function deletePaper(id: string) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  await prisma.paper.delete({ where: { id } });
  revalidatePath("/admin/papers");
}

export async function savePaperDocument(paperId: string, docType: "question_paper" | "answer_key", storagePath: string) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  // Upsert: delete existing doc of same type, then create
  await prisma.paperDocument.deleteMany({
    where: { paperId, docType },
  });

  await prisma.paperDocument.create({
    data: {
      paperId,
      docType,
      storagePath,
    },
  });

  revalidatePath(`/admin/papers/${paperId}`);
}

export async function saveQuestions(
  paperId: string,
  questions: Array<{
    id?: string;
    questionNumber: string;
    fullMarks: number;
    choiceType: "none" | "or" | "any_n";
    choiceGroup: string | null;
    choiceN: number | null;
    displayOrder: number;
  }>
) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  // Delete all existing questions for this paper and re-create
  await prisma.question.deleteMany({ where: { paperId } });

  await prisma.question.createMany({
    data: questions.map((q) => ({
      paperId,
      questionNumber: q.questionNumber,
      fullMarks: q.fullMarks,
      choiceType: q.choiceType,
      choiceGroup: q.choiceGroup,
      choiceN: q.choiceN,
      displayOrder: q.displayOrder,
    })),
  });

  revalidatePath(`/admin/papers/${paperId}`);
}

export async function getEvaluators() {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  return prisma.user.findMany({
    where: { role: "evaluator" },
    select: { id: true, name: true, email: true },
  });
}

export async function assignEvaluator(paperId: string, evaluatorId: string) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  await prisma.evaluatorAssignment.upsert({
    where: {
      paperId_evaluatorId: { paperId, evaluatorId },
    },
    create: { paperId, evaluatorId },
    update: {},
  });

  // Auto-assign unassigned booklets to this evaluator
  await prisma.booklet.updateMany({
    where: {
      paperId,
      assignedTo: null,
    },
    data: {
      assignedTo: evaluatorId,
    },
  });

  revalidatePath(`/admin/papers/${paperId}`);
}

export async function removeEvaluatorAssignment(paperId: string, evaluatorId: string) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  await prisma.evaluatorAssignment.deleteMany({
    where: { paperId, evaluatorId },
  });

  revalidatePath(`/admin/papers/${paperId}`);
}
