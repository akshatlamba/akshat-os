import type { ExamChapter, ExamTopic, ExamUnit } from "@/app/types/os";

export interface PdfStructuredTextItemLike {
  str: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  fontSize?: number;
  hasEOL?: boolean;
}

export interface ParsedSyllabusResult {
  examNameSuggestion: string;
  units: ExamUnit[];
  warnings: string[];
  rawExtractedText: string;
}

const UNIT_REGEX =
  /^(?:UNIT|MODULE|BLOCK|SECTION)\s*[-–—.: ]*([IVXLCDM]+|\d+|[A-Z])(?:\s*[-–—:.]\s*(.*))?$/i;

const PAPER_REGEX =
  /^(?:PAPER|SUBJECT|PART)\s*[-–—.: ]*([IVXLCDM]+|\d+|[A-Z])?(?:\s*[-–—:.]\s*(.*))?$/i;

const CHAPTER_REGEX =
  /^(?:CHAPTER|CH\.?)\s*[-–—.: ]*([IVXLCDM]+|\d+)(?:\s*[-–—:.]\s*(.*))?$/i;

const DOTTED_CHAPTER_REGEX = /^(\d+\.\d+)\s+([^,;]{3,90}):?$/;

const BULLET_PREFIX_REGEX =
  /^(?:[-•▪◦*]+|\(\s*[a-z0-9]+\s*\)|[a-z]\)|(?:\d+[.)]))\s+/i;

const PAGE_NOISE_REGEX =
  /^(?:page\s*\d+(?:\s*(?:of|\/)\s*\d+)?|\d+\s*\/\s*\d+|\d{1,3})$/i;

function makeTopic(title: string, order: number): ExamTopic {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    status: "Pending",
    revisionCount: 0,
    notes: "",
    order,
  };
}

/**
 * Reconstructs clean reading-order lines from PDF.js / unpdf positioned items,
 * preserving line boundaries and fixing hyphenated PDF word wraps.
 */
export function reconstructLinesFromPdfPages(
  pages: PdfStructuredTextItemLike[][]
): string {
  const pageBlocks: string[] = [];

  for (const items of pages) {
    if (!items || items.length === 0) continue;

    interface LineBucket {
      y: number;
      fontSize: number;
      items: PdfStructuredTextItemLike[];
    }

    const buckets: LineBucket[] = [];

    for (const item of items) {
      const text = item.str ?? "";
      if (!text.trim()) continue;
      const fontSize = item.fontSize && item.fontSize > 0 ? item.fontSize : 11;
      const tolerance = Math.max(2.5, fontSize * 0.45);

      let matched: LineBucket | undefined;
      for (const bucket of buckets) {
        if (Math.abs(bucket.y - item.y) <= tolerance) {
          matched = bucket;
          break;
        }
      }
      if (matched) {
        matched.items.push(item);
      } else {
        buckets.push({ y: item.y, fontSize, items: [item] });
      }
    }

    // PDF y=0 is bottom-left; higher y comes first on page.
    buckets.sort((a, b) => b.y - a.y);

    const lines: string[] = [];
    for (const bucket of buckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      let line = "";
      let prevEnd = Number.NEGATIVE_INFINITY;

      for (const frag of bucket.items) {
        const chunk = frag.str.replace(/\s+/g, " ");
        if (!chunk.trim()) continue;
        if (line.length > 0) {
          const gap = frag.x - prevEnd;
          if (gap > Math.max(1.5, bucket.fontSize * 0.18) && !line.endsWith(" ") && !chunk.startsWith(" ")) {
            line += " ";
          }
        }
        line += chunk;
        prevEnd = frag.x + (frag.width ?? chunk.length * bucket.fontSize * 0.45);
      }

      const trimmed = line.replace(/\s+/g, " ").trim();
      if (!trimmed || PAGE_NOISE_REGEX.test(trimmed)) continue;

      if (
        lines.length > 0 &&
        lines[lines.length - 1].endsWith("-") &&
        /^[a-z]/.test(trimmed)
      ) {
        lines[lines.length - 1] =
          lines[lines.length - 1].slice(0, -1) + trimmed;
      } else {
        lines.push(trimmed);
      }
    }

    if (lines.length > 0) {
      pageBlocks.push(lines.join("\n"));
    }
  }

  return pageBlocks.join("\n");
}

function splitOutsideParens(input: string, delimiters: Set<string>): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "(" || ch === "[" || ch === "{") {
      depth++;
      current += ch;
      continue;
    }
    if ((ch === ")" || ch === "]" || ch === "}") && depth > 0) {
      depth--;
      current += ch;
      continue;
    }
    if (depth === 0 && delimiters.has(ch)) {
      const clean = current.trim();
      if (clean) parts.push(clean);
      current = "";
      continue;
    }
    current += ch;
  }

  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function cleanBulletPrefix(line: string): string {
  return line.replace(BULLET_PREFIX_REGEX, "").trim();
}

function expandLineIntoTopics(rawLine: string): string[] {
  const stripped = cleanBulletPrefix(rawLine).replace(/\.$/, "").trim();
  if (!stripped) return [];

  // Split first by semicolons; then split segments by commas only if multiple distinct items exist.
  const semiParts = splitOutsideParens(stripped, new Set([";"]));
  const results: string[] = [];

  for (const seg of semiParts) {
    const commaParts = splitOutsideParens(seg, new Set([","]));
    const looksLikeTopicList =
      commaParts.length >= 2 &&
      commaParts.every((p) => p.length >= 2 && !/^(?:e\.g|i\.e|etc)$/i.test(p));

    if (looksLikeTopicList && seg.length > 42) {
      for (const piece of commaParts) {
        if (piece.length >= 2) results.push(piece);
      }
    } else if (commaParts.length >= 3) {
      for (const piece of commaParts) {
        if (piece.length >= 2) results.push(piece);
      }
    } else {
      results.push(seg);
    }
  }

  return results
    .map((t) => cleanBulletPrefix(t).replace(/\s+/g, " ").trim())
    .filter((t) => t.length >= 2);
}

function cleanHourTag(text: string): string {
  return text
    .replace(/\s*[\[(]\s*\d+\s*(?:hrs?|hours?|lectures?)\s*[\])]\s*$/i, "")
    .trim();
}

/**
 * Parses syllabus text (from PDF extraction or manual input) into structured
 * Subject/Paper -> Unit/Module -> optional Chapter -> Topic hierarchies
 * without altering original topic wording or inventing content.
 */
export function parseSyllabusText(
  rawText: string,
  examNameHint?: string
): ParsedSyllabusResult {
  const normalizedInput = rawText.replace(/\r\n?/g, "\n").trim();
  const warnings: string[] = [];

  if (!normalizedInput) {
    return {
      examNameSuggestion: examNameHint?.trim() || "",
      units: [],
      warnings: ["No syllabus text was provided."],
      rawExtractedText: "",
    };
  }

  const rawLines = normalizedInput
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0 && !PAGE_NOISE_REGEX.test(l));

  let examNameSuggestion = examNameHint?.trim() || "";
  const explicitExamLineIdx = rawLines.findIndex((l) =>
    /^(?:Examination|Exam|Course(?:\s+Title|\s+Name)?)\s*:/i.test(l)
  );

  let startIdx = 0;
  if (explicitExamLineIdx !== -1) {
    const match = rawLines[explicitExamLineIdx].match(
      /^(?:Examination|Exam|Course(?:\s+Title|\s+Name)?)\s*:\s*(.+)$/i
    );
    if (match?.[1] && !examNameSuggestion) {
      examNameSuggestion = match[1].trim();
    }
    if (explicitExamLineIdx === 0) {
      startIdx = 1;
    }
  } else if (!examNameSuggestion && rawLines.length > 1) {
    const first = rawLines[0];
    if (
      !UNIT_REGEX.test(first) &&
      !PAPER_REGEX.test(first) &&
      !BULLET_PREFIX_REGEX.test(first) &&
      first.length <= 90 &&
      !first.includes(",") &&
      !first.includes(";")
    ) {
      examNameSuggestion = first;
      startIdx = 1;
    }
  }

  const units: ExamUnit[] = [];
  let currentPaper: string | undefined;
  let currentUnit: ExamUnit | null = null;
  let currentChapter: ExamChapter | null = null;

  function ensureUnit(fallbackTitle = "Unit I — General Syllabus"): ExamUnit {
    if (!currentUnit) {
      currentUnit = {
        id: crypto.randomUUID(),
        title: fallbackTitle,
        subjectPaper: currentPaper,
        order: units.length,
        topics: [],
      };
      units.push(currentUnit);
    }
    return currentUnit;
  }

  function addTopicsToCurrentTarget(topicTitles: string[]) {
    if (topicTitles.length === 0) return;
    const unit = ensureUnit();
    if (currentChapter) {
      for (const title of topicTitles) {
        currentChapter.topics.push(
          makeTopic(title, currentChapter.topics.length)
        );
      }
      return;
    }
    for (const title of topicTitles) {
      unit.topics.push(makeTopic(title, unit.topics.length));
    }
  }

  for (let i = startIdx; i < rawLines.length; i++) {
    const line = rawLines[i];

    // 1. Check Paper / Subject grouping
    const paperMatch = line.match(PAPER_REGEX);
    if (paperMatch && !line.includes(",")) {
      const label = cleanHourTag(line);
      if (label.length <= 120) {
        currentPaper = label;
        currentChapter = null;
        continue;
      }
    }

    // 2. Check Unit / Module heading
    const unitMatch = line.match(UNIT_REGEX);
    if (unitMatch) {
      const rawBody = cleanHourTag(line);
      // Handle cases where topics are inline after colon: "Unit I - Basics: Topic A, Topic B"
      const colonIdx = rawBody.indexOf(":");
      let headingTitle = rawBody;
      let trailingTopics = "";

      if (colonIdx > 0 && colonIdx < 65) {
        const afterColon = rawBody.slice(colonIdx + 1).trim();
        if (afterColon.includes(",") || afterColon.includes(";")) {
          headingTitle = rawBody.slice(0, colonIdx).trim();
          trailingTopics = afterColon;
        }
      }

      currentUnit = {
        id: crypto.randomUUID(),
        title: headingTitle,
        subjectPaper: currentPaper,
        order: units.length,
        topics: [],
      };
      units.push(currentUnit);
      currentChapter = null;

      if (trailingTopics) {
        addTopicsToCurrentTarget(expandLineIntoTopics(trailingTopics));
      }
      continue;
    }

    // 3. Check Chapter / sub-section heading inside a unit
    const chapterMatch = line.match(CHAPTER_REGEX) ?? line.match(DOTTED_CHAPTER_REGEX);
    if (chapterMatch && !line.includes(",") && !line.includes(";")) {
      const unit = ensureUnit();
      const chTitle = cleanHourTag(line.replace(/:$/, "").trim());
      if (!unit.chapters) unit.chapters = [];
      currentChapter = {
        id: crypto.randomUUID(),
        title: chTitle,
        order: unit.chapters.length,
        topics: [],
      };
      unit.chapters.push(currentChapter);
      continue;
    }

    // 4. Numbered or capitalized standalone section headings if line ends with ":" and has no commas
    if (
      !BULLET_PREFIX_REGEX.test(line) &&
      line.endsWith(":") &&
      line.length <= 95 &&
      !line.includes(",")
    ) {
      const cleanHeading = cleanHourTag(line.slice(0, -1));
      if (currentUnit && currentUnit.topics.length === 0 && (!currentUnit.chapters || currentUnit.chapters.length === 0)) {
        currentUnit.title = `${currentUnit.title} — ${cleanHeading}`;
      } else {
        currentUnit = {
          id: crypto.randomUUID(),
          title: cleanHeading,
          subjectPaper: currentPaper,
          order: units.length,
          topics: [],
        };
        units.push(currentUnit);
        currentChapter = null;
      }
      continue;
    }

    // 5. Regular topic line / bullet / comma-delimited clause
    addTopicsToCurrentTarget(expandLineIntoTopics(line));
  }

  // Prune completely empty units only if other populated units exist
  const nonEmptyUnits = units.filter(
    (u) =>
      u.topics.length > 0 ||
      (u.chapters && u.chapters.some((c) => c.topics.length > 0))
  );
  const finalUnits = (nonEmptyUnits.length > 0 ? nonEmptyUnits : units).map(
    (u, idx) => ({ ...u, order: idx })
  );

  if (finalUnits.length === 1 && finalUnits[0].title === "Unit I — General Syllabus") {
    warnings.push(
      "No explicit Unit/Module headings were detected, so topics were grouped under a single unit. You can split or add units in the preview below."
    );
  }

  const totalTopics = finalUnits.reduce(
    (sum, u) =>
      sum +
      u.topics.length +
      (u.chapters?.reduce((cs, c) => cs + c.topics.length, 0) ?? 0),
    0
  );
  if (totalTopics === 0) {
    warnings.push(
      "No individual topics were detected automatically. Add or split topics in the preview editor before saving."
    );
  }

  return {
    examNameSuggestion,
    units: finalUnits,
    warnings,
    rawExtractedText: normalizedInput,
  };
}
