import { NextRequest } from "next/server";
import { extractText, extractTextItems } from "unpdf";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";
import {
  parseSyllabusText,
  reconstructLinesFromPdfPages,
} from "@/app/lib/syllabus-parser";

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_RAW_TEXT_CHARS = 100_000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const MAX_RATE_LIMIT_ENTRIES = 500;

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkUserRateLimit(userId: string): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const existing = rateLimitMap.get(userId);
  if (!existing || existing.resetAt <= now) {
    if (!existing && rateLimitMap.size >= MAX_RATE_LIMIT_ENTRIES) {
      const oldest = rateLimitMap.keys().next().value;
      if (oldest) rateLimitMap.delete(oldest);
    }
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return Response.json(
      { error: "Authentication service is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const rate = checkUserRateLimit(user.id);
  if (!rate.allowed) {
    return Response.json(
      {
        error: `Rate limit exceeded. Try again in ${rate.retryAfterSec}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const fileEntry = formData.get("file");
      const examNameEntry = formData.get("examName");
      const examNameHint =
        typeof examNameEntry === "string" ? examNameEntry.slice(0, 200) : "";

      if (!(fileEntry instanceof File)) {
        return Response.json(
          { error: "Please select a PDF file to upload." },
          { status: 400 }
        );
      }

      if (fileEntry.size === 0) {
        return Response.json(
          { error: "Uploaded PDF file is empty." },
          { status: 400 }
        );
      }

      if (fileEntry.size > MAX_PDF_BYTES) {
        return Response.json(
          { error: "PDF file exceeds the 5 MB upload limit." },
          { status: 413 }
        );
      }

      const isPdfMime =
        fileEntry.type === "application/pdf" ||
        fileEntry.name.toLowerCase().endsWith(".pdf");
      if (!isPdfMime) {
        return Response.json(
          { error: "Only PDF (.pdf) files are accepted." },
          { status: 400 }
        );
      }

      const arrayBuffer = await fileEntry.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      if (!hasPdfMagicHeader(bytes)) {
        return Response.json(
          { error: "The uploaded file is not a valid PDF document." },
          { status: 400 }
        );
      }

      let rawExtractedText = "";
      let pageCount = 0;

      try {
        const structured = await extractTextItems(bytes);
        pageCount = structured.totalPages;
        rawExtractedText = reconstructLinesFromPdfPages(structured.items);
      } catch {
        // Fallback to plain extractText if item layout fails on a PDF variant.
        const plain = await extractText(bytes, { mergePages: true });
        pageCount = plain.totalPages;
        rawExtractedText = typeof plain.text === "string" ? plain.text : "";
      }

      const nonWhitespaceCount = rawExtractedText.replace(/\s+/g, "").length;
      if (nonWhitespaceCount < 25) {
        return Response.json(
          {
            error:
              "This PDF appears to be scanned or image-only with no selectable text layer. Paste the syllabus text manually instead.",
          },
          { status: 422 }
        );
      }

      const boundedText = rawExtractedText.slice(0, MAX_RAW_TEXT_CHARS);
      const parsed = parseSyllabusText(boundedText, examNameHint);

      return Response.json({
        ...parsed,
        pageCount,
        sourceFileName: fileEntry.name.slice(0, 200),
      });
    }

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as {
        examName?: unknown;
        rawText?: unknown;
      };
      const examName =
        typeof body?.examName === "string" ? body.examName.slice(0, 200) : "";
      const rawText =
        typeof body?.rawText === "string"
          ? body.rawText.slice(0, MAX_RAW_TEXT_CHARS)
          : "";

      if (!rawText.trim()) {
        return Response.json(
          { error: "Please paste or enter syllabus text to organize." },
          { status: 400 }
        );
      }

      const parsed = parseSyllabusText(rawText, examName);
      return Response.json({
        ...parsed,
        pageCount: 1,
      });
    }

    return Response.json(
      { error: "Unsupported Content-Type. Expected multipart/form-data or application/json." },
      { status: 415 }
    );
  } catch (err) {
    console.error(
      "Syllabus parse error:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return Response.json(
      { error: "Could not read this syllabus. Try pasting the syllabus text manually." },
      { status: 500 }
    );
  }
}
