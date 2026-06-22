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

export function computeTotal(questions: Question[], marks: Mark[]): number {
  const markMap = new Map<string, Mark>();
  for (const m of marks) {
    markMap.set(m.questionId, m);
  }

  let total = 0;

  // 1. Standalone questions (choice_type = 'none')
  const standalone = questions.filter((q) => q.choiceType === "none");
  for (const q of standalone) {
    const m = markMap.get(q.id);
    if (m && !m.isNa) {
      total += m.awardedMarks;
    }
  }

  // 2. OR groups
  const orGroups = new Map<string, Question[]>();
  for (const q of questions.filter((q) => q.choiceType === "or")) {
    const group = q.choiceGroup || q.id;
    if (!orGroups.has(group)) orGroups.set(group, []);
    orGroups.get(group)!.push(q);
  }

  for (const [, groupQuestions] of orGroups) {
    const answered = groupQuestions
      .map((q) => {
        const m = markMap.get(q.id);
        return m && !m.isNa ? m.awardedMarks : null;
      })
      .filter((v): v is number => v !== null);

    if (answered.length > 0) {
      // Take the highest if multiple answered (conflict case)
      total += Math.max(...answered);
    }
  }

  // 3. ANY_N groups
  const anyNGroups = new Map<string, { questions: Question[]; n: number }>();
  for (const q of questions.filter((q) => q.choiceType === "any_n")) {
    const group = q.choiceGroup || q.id;
    if (!anyNGroups.has(group)) {
      anyNGroups.set(group, { questions: [], n: q.choiceN || 1 });
    }
    anyNGroups.get(group)!.questions.push(q);
  }

  for (const [, { questions: groupQuestions, n }] of anyNGroups) {
    const answered = groupQuestions
      .map((q) => {
        const m = markMap.get(q.id);
        return m && !m.isNa ? m.awardedMarks : null;
      })
      .filter((v): v is number => v !== null)
      .sort((a, b) => b - a); // Sort descending to take best N

    const take = Math.min(answered.length, n);
    for (let i = 0; i < take; i++) {
      total += answered[i];
    }
  }

  return total;
}
