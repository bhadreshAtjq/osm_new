"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function toggleBlankPage(bookletId: string, pageNumber: number) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const existing = await prisma.blankPage.findUnique({
    where: {
      bookletId_pageNumber: { bookletId, pageNumber },
    },
  });

  if (existing) {
    await prisma.blankPage.delete({
      where: { id: existing.id },
    });
    return null;
  }

  return prisma.blankPage.create({
    data: {
      bookletId,
      pageNumber,
      stampedBy: session.user.id,
    },
  });
}

export async function getBlankPages(bookletId: string) {
  return prisma.blankPage.findMany({
    where: { bookletId },
  });
}
