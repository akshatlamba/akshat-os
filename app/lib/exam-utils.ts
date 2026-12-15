import type {
  ExamChapter,
  ExamTopic,
  ExamTopicStatus,
  ExamUnit,
  ExamWorkspace,
  PolityTopic,
} from "@/app/types/os";

export interface FlattenedExamTopic {
  unitId: string;
  unitTitle: string;
  subjectPaper?: string;
  chapterId?: string;
  chapterTitle?: string;
  topic: ExamTopic;
}

export interface ProgressCounts {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  pct: number;
}

export function flattenUnitTopics(unit: ExamUnit): Array<{
  chapterId?: string;
  chapterTitle?: string;
  topic: ExamTopic;
}> {
  const direct = [...unit.topics]
    .sort((a, b) => a.order - b.order)
    .map((topic) => ({ topic }));

  const fromChapters = [...(unit.chapters ?? [])]
    .sort((a, b) => a.order - b.order)
    .flatMap((chapter) =>
      [...chapter.topics]
        .sort((a, b) => a.order - b.order)
        .map((topic) => ({
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          topic,
        }))
    );

  return [...direct, ...fromChapters];
}

export function flattenExamTopics(exam: ExamWorkspace): FlattenedExamTopic[] {
  return [...exam.units]
    .sort((a, b) => a.order - b.order)
    .flatMap((unit) =>
      flattenUnitTopics(unit).map((entry) => ({
        unitId: unit.id,
        unitTitle: unit.title,
        subjectPaper: unit.subjectPaper,
        chapterId: entry.chapterId,
        chapterTitle: entry.chapterTitle,
        topic: entry.topic,
      }))
    );
}

function summarizeTopics(topics: ExamTopic[]): ProgressCounts {
  const total = topics.length;
  const completed = topics.filter((t) => t.status === "Completed").length;
  const inProgress = topics.filter((t) => t.status === "In Progress").length;
  const pending = total - completed - inProgress;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, inProgress, pending, pct };
}

export function computeUnitProgress(unit: ExamUnit): ProgressCounts {
  return summarizeTopics(flattenUnitTopics(unit).map((e) => e.topic));
}

export function computeExamProgress(exam: ExamWorkspace): ProgressCounts {
  return summarizeTopics(flattenExamTopics(exam).map((e) => e.topic));
}

export function nextTopicStatus(status: ExamTopicStatus): ExamTopicStatus {
  if (status === "Pending") return "In Progress";
  if (status === "In Progress") return "Completed";
  return "Pending";
}

export function reorderOrderedItems<T extends { order: number }>(
  items: T[],
  index: number,
  direction: "up" | "down"
): T[] {
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || index >= items.length || targetIndex < 0 || targetIndex >= items.length) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, moved);
  return copy.map((item, idx) => ({ ...item, order: idx }));
}

export function updateTopicInUnits(
  units: ExamUnit[],
  topicId: string,
  updater: (topic: ExamTopic) => ExamTopic
): ExamUnit[] {
  return units.map((unit) => ({
    ...unit,
    topics: unit.topics.map((t) => (t.id === topicId ? updater(t) : t)),
    chapters: unit.chapters?.map((ch) => ({
      ...ch,
      topics: ch.topics.map((t) => (t.id === topicId ? updater(t) : t)),
    })),
  }));
}

export function deleteTopicInUnits(units: ExamUnit[], topicId: string): ExamUnit[] {
  return units.map((unit) => ({
    ...unit,
    topics: unit.topics
      .filter((t) => t.id !== topicId)
      .map((t, idx) => ({ ...t, order: idx })),
    chapters: unit.chapters?.map((ch) => ({
      ...ch,
      topics: ch.topics
        .filter((t) => t.id !== topicId)
        .map((t, idx) => ({ ...t, order: idx })),
    })),
  }));
}

export function appendTopicToUnit(
  units: ExamUnit[],
  unitId: string,
  topic: ExamTopic,
  chapterId?: string
): ExamUnit[] {
  return units.map((unit) => {
    if (unit.id !== unitId) return unit;
    if (chapterId && unit.chapters) {
      return {
        ...unit,
        chapters: unit.chapters.map((ch) =>
          ch.id === chapterId
            ? { ...ch, topics: [...ch.topics, { ...topic, order: ch.topics.length }] }
            : ch
        ),
      };
    }
    return {
      ...unit,
      topics: [...unit.topics, { ...topic, order: unit.topics.length }],
    };
  });
}

export function addChapterToUnit(
  units: ExamUnit[],
  unitId: string,
  chapterTitle: string
): ExamUnit[] {
  return units.map((unit) => {
    if (unit.id !== unitId) return unit;
    const existing = unit.chapters ?? [];
    const nextChapter: ExamChapter = {
      id: crypto.randomUUID(),
      title: chapterTitle.trim(),
      order: existing.length,
      topics: [],
    };
    return {
      ...unit,
      chapters: [...existing, nextChapter],
    };
  });
}

export function migrateLegacySectionHref(href: string): string {
  return href === "/polity" ? "/exams" : href;
}

/**
 * Converts legacy flat PolityTopic records into a structured "Polity Preparation"
 * ExamWorkspace grouped by `module`, preserving statuses, revision counts, and notes.
 */
export function migrateLegacyPolityToExamWorkspaces(
  polityTopics: PolityTopic[] | undefined,
  dailyTargetMinutes = 45,
  todayIso = new Date().toISOString()
): ExamWorkspace[] {
  if (!Array.isArray(polityTopics) || polityTopics.length === 0) {
    return [];
  }

  const unitMap = new Map<string, ExamTopic[]>();
  for (const item of polityTopics) {
    const unitTitle = item.module?.trim() || "General Polity";
    const list = unitMap.get(unitTitle) ?? [];
    list.push({
      id: item.id,
      title: item.title,
      status: item.status,
      revisionCount: item.revisionCount ?? 0,
      lastRevisedAt: item.lastRevisedAt,
      targetDate: item.targetDate,
      notes: item.notes ?? "",
      order: list.length,
    });
    unitMap.set(unitTitle, list);
  }

  const units: ExamUnit[] = Array.from(unitMap.entries()).map(
    ([unitTitle, topics], idx) => ({
      id: `migrated-polity-unit-${idx + 1}`,
      title: unitTitle,
      order: idx,
      topics,
    })
  );

  return [
    {
      id: "migrated-polity-exam",
      name: "Polity Preparation",
      category: "Migrated Track",
      dailyTargetMinutes: dailyTargetMinutes > 0 ? dailyTargetMinutes : 45,
      archived: false,
      sourceType: "manual",
      createdAt: todayIso,
      updatedAt: todayIso,
      units,
    },
  ];
}
