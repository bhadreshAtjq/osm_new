"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

function generateInternalCode(): string {
  const num = Math.floor(Math.random() * 9999) + 1;
  return `OSM-${num.toString().padStart(4, "0")}`;
}

async function getUniqueInternalCode(): Promise<string> {
  let code = generateInternalCode();
  let exists = await prisma.booklet.findUnique({ where: { internalCode: code } });
  while (exists) {
    code = generateInternalCode();
    exists = await prisma.booklet.findUnique({ where: { internalCode: code } });
  }
  return code;
}

export async function createBooklet(data: {
  paperId: string;
  studentName: string;
  rollNumber: string;
  seatNumber: string;
  storagePath: string;
}) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const internalCode = await getUniqueInternalCode();

  // Check if there's an evaluator assigned to this paper
  const assignment = await prisma.evaluatorAssignment.findFirst({
    where: { paperId: data.paperId },
  });

  const booklet = await prisma.booklet.create({
    data: {
      paperId: data.paperId,
      internalCode,
      studentName: data.studentName,
      rollNumber: data.rollNumber,
      seatNumber: data.seatNumber,
      storagePath: data.storagePath,
      assignedTo: assignment?.evaluatorId || null,
    },
  });

  revalidatePath(`/admin/papers/${data.paperId}`);
  return booklet;
}

export async function getBookletsForEvaluator() {
  const session = await auth();
  if (!session || session.user.role !== "evaluator") {
    throw new Error("Unauthorized");
  }

  const assignments = await prisma.evaluatorAssignment.findMany({
    where: { evaluatorId: session.user.id },
    include: {
      paper: {
        include: {
          booklets: {
            where: { assignedTo: session.user.id },
            select: {
              id: true,
              internalCode: true,
              status: true,
              totalMarks: true,
              evaluatedAt: true,
            },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });

  return assignments.map((a: any) => ({
    paper: {
      id: a.paper.id,
      title: a.paper.title,
      subject: a.paper.subject,
      status: a.paper.status,
    },
    booklets: a.paper.booklets,
  }));
}

export async function getBookletForEvaluation(bookletId: string) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const booklet = await prisma.booklet.findUnique({
    where: { id: bookletId },
    include: {
      paper: {
        include: {
          questions: { orderBy: { displayOrder: "asc" } },
          documents: true,
        },
      },
      marks: {
        include: {
          question: true,
        },
      },
      blankPages: true,
    },
  });

  if (!booklet) throw new Error("Booklet not found");

  // Evaluators can only access their assigned booklets
  if (session.user.role === "evaluator" && booklet.assignedTo !== session.user.id) {
    throw new Error("Forbidden");
  }

  // Strip student identity for evaluators
  if (session.user.role === "evaluator") {
    return {
      ...booklet,
      studentName: undefined,
      rollNumber: undefined,
      seatNumber: undefined,
    };
  }

  return booklet;
}

export async function updateBookletStatus(bookletId: string, status: "pending" | "in_progress" | "evaluated" | "review") {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const updateData: any = { status };

  if (status === "evaluated") {
    updateData.evaluatedAt = new Date();
  }

  await prisma.booklet.update({
    where: { id: bookletId },
    data: updateData,
  });
}

export async function deleteBooklet(bookletId: string) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const booklet = await prisma.booklet.findUnique({ where: { id: bookletId } });
  if (!booklet) throw new Error("Booklet not found");

  await prisma.booklet.delete({ where: { id: bookletId } });
  revalidatePath(`/admin/papers/${booklet.paperId}`);
}
