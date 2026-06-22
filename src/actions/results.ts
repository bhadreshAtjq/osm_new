"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { computeTotal } from "@/lib/marks/compute-total";

export async function getResults(paperId: string) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  return prisma.booklet.findMany({
    where: { paperId },
    select: {
      id: true,
      internalCode: true,
      studentName: true,
      rollNumber: true,
      seatNumber: true,
      status: true,
      totalMarks: true,
      evaluatedAt: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function finalizeBooklet(bookletId: string) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const booklet = await prisma.booklet.findUnique({
    where: { id: bookletId },
    include: {
      paper: {
        include: {
          questions: { orderBy: { displayOrder: "asc" } },
        },
      },
      marks: true,
    },
  });

  if (!booklet) throw new Error("Booklet not found");

  if (session.user.role === "evaluator" && booklet.assignedTo !== session.user.id) {
    throw new Error("Forbidden");
  }

  const totalMarks = computeTotal(booklet.paper.questions, booklet.marks);

  await prisma.booklet.update({
    where: { id: bookletId },
    data: {
      status: "evaluated",
      totalMarks,
      evaluatedAt: new Date(),
    },
  });

  return { totalMarks };
}

export async function exportResultsCSV(paperId: string) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const paper = await prisma.paper.findUnique({
    where: { id: paperId },
  });

  const booklets = await prisma.booklet.findMany({
    where: { paperId },
    orderBy: { createdAt: "asc" },
  });

  const headers = ["Internal Code", "Student Name", "Roll Number", "Seat Number", "Total Marks", "Status"];
  const rows = booklets.map((b) => [
    b.internalCode,
    b.studentName,
    b.rollNumber,
    b.seatNumber,
    b.totalMarks?.toString() || "-",
    b.status,
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${c}"`).join(","))].join("\n");

  return { csv, filename: `${paper?.title || "results"}_results.csv` };
}
