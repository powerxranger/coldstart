import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { extractProfileWithAi } from "@/lib/ai";
import { heuristicProfile, mergeProfile } from "@/lib/cv";
import { prisma } from "@/lib/db";

export const maxDuration = 60;

async function extractTextFromFile(file: File, buffer: Buffer) {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    const { extractText } = await import("unpdf");
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    return { text: result.text, pages: result.totalPages };
  }
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value, pages: null };
  }
  if (name.endsWith(".txt") || name.endsWith(".md") || name.endsWith(".rtf")) {
    return { text: buffer.toString("utf8"), pages: null };
  }
  throw new Error("Unsupported file type. Use PDF, DOCX, TXT or MD.");
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "No session" }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Choose a CV file to upload." },
        { status: 400 },
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: "Please upload a file smaller than 5 MB." },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { text, pages } = await extractTextFromFile(file, buffer);
    const cleaned = text
      .replace(/\u0000/g, "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (cleaned.length < 40) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "We could not read enough text from that file. If it is a scanned PDF, paste your CV text instead.",
        },
        { status: 422 },
      );
    }

    const base = heuristicProfile(cleaned);
    const aiProfile = await extractProfileWithAi(cleaned);
    const profile = mergeProfile(base, aiProfile);

    const keepFile =
      (file.name.toLowerCase().endsWith(".pdf") ||
        file.name.toLowerCase().endsWith(".docx")) &&
      buffer.length <= 4 * 1024 * 1024;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        rawCvText: cleaned.slice(0, 40000),
        resumeFileName: keepFile ? file.name : null,
        resumeData: keepFile ? buffer.toString("base64") : null,
      },
    });

    return NextResponse.json({
      ok: true,
      profile,
      rawText: cleaned.slice(0, 20000),
      pages,
      aiExtracted: Boolean(aiProfile),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not read that CV. Try a PDF or paste the text.",
      },
      { status: 422 },
    );
  }
}
