import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getS3Object } from "@/lib/s3";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { path } = await params;
  const key = path.join("/");

  try {
    // Verify access: admin can access everything, evaluator only assigned papers
    if ((session.user as any).role === "evaluator") {
      const paperId = key.split("/")[1];
      if (paperId) {
        const assignment = await prisma.evaluatorAssignment.findFirst({
          where: {
            paperId,
            evaluatorId: session.user.id,
          },
        });
        if (!assignment) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
    }

    const response = await getS3Object(key);
    const body = await response.Body?.transformToByteArray();

    if (!body) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    return new NextResponse(Buffer.from(body), {
      headers: {
        "Content-Type": response.ContentType || "application/pdf",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("PDF proxy error:", error);
    return NextResponse.json({ error: "Failed to fetch file" }, { status: 500 });
  }
}
