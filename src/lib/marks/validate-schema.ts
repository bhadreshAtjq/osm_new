interface Question {
  id: string;
  questionNumber: string;
  fullMarks: number;
  choiceType: "none" | "or" | "any_n";
  choiceGroup: string | null;
  choiceN: number | null;
}

interface Mark {
  questionId: string;
  awardedMarks: number;
  isNa: boolean;
}

export interface ValidationError {
  type: "missing" | "conflict" | "incomplete_group";
  message: string;
  questionNumbers: string[];
}

export function validateSchema(questions: Question[], marks: Mark[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const markMap = new Map<string, Mark>();
  for (const m of marks) {
    markMap.set(m.questionId, m);
  }

  // 1. Standalone: each must have marks or NA
  const standalone = questions.filter((q) => q.choiceType === "none");
  for (const q of standalone) {
    const m = markMap.get(q.id);
    if (!m) {
      errors.push({
        type: "missing",
        message: `${q.questionNumber} has not been marked.`,
        questionNumbers: [q.questionNumber],
      });
    }
  }

  // 2. OR groups: exactly one must be answered
  const orGroups = new Map<string, Question[]>();
  for (const q of questions.filter((q) => q.choiceType === "or")) {
    const group = q.choiceGroup || q.id;
    if (!orGroups.has(group)) orGroups.set(group, []);
    orGroups.get(group)!.push(q);
  }

  for (const [, groupQuestions] of orGroups) {
    const answered = groupQuestions.filter((q) => {
      const m = markMap.get(q.id);
      return m && !m.isNa;
    });
    const naMarked = groupQuestions.filter((q) => {
      const m = markMap.get(q.id);
      return m?.isNa;
    });
    const unmarked = groupQuestions.filter((q) => !markMap.has(q.id));

    if (answered.length === 0 && naMarked.length === 0 && unmarked.length > 0) {
      const nums = groupQuestions.map((q) => q.questionNumber);
      errors.push({
        type: "missing",
        message: `OR group — mark either ${nums.join(" or ")}.`,
        questionNumbers: nums,
      });
    }

    if (answered.length > 1) {
      const nums = answered.map((q) => q.questionNumber);
      errors.push({
        type: "conflict",
        message: `OR group conflict — mark either ${nums.join(" or ")}, not both. Higher marks will be taken.`,
        questionNumbers: nums,
      });
    }
  }

  // 3. ANY_N groups: at least N must be answered
  const anyNGroups = new Map<string, { questions: Question[]; n: number }>();
  for (const q of questions.filter((q) => q.choiceType === "any_n")) {
    const group = q.choiceGroup || q.id;
    if (!anyNGroups.has(group)) {
      anyNGroups.set(group, { questions: [], n: q.choiceN || 1 });
    }
    anyNGroups.get(group)!.questions.push(q);
  }

  for (const [, { questions: groupQuestions, n }] of anyNGroups) {
    const answered = groupQuestions.filter((q) => {
      const m = markMap.get(q.id);
      return m && !m.isNa;
    });

    if (answered.length < n) {
      const nums = groupQuestions.map((q) => q.questionNumber);
      errors.push({
        type: "incomplete_group",
        message: `ANY ${n} group — ${answered.length} of ${n} required answered (${nums.join(", ")}).`,
        questionNumbers: nums,
      });
    }
  }

  return errors;
}
