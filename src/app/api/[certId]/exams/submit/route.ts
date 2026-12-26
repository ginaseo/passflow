import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/apiError";
import { gradeAnswer } from "@/lib/grading";
import type { SubmitAnswerItem, SubmitResult } from "@/types/question";
import { getFsQuestionRepository } from "@/repositories/FsQuestionRepository";

// 전체 문항(현재 최대 약 3,800개)을 한 번에 푸는 경우까지 허용한다.
const MAX_ANSWERS = 5000;

function isAnswerItem(item: unknown): item is SubmitAnswerItem {
  if (typeof item !== "object" || item === null) return false;
  const { questionId, selectedAnswer } = item as Record<string, unknown>;
  return (
    typeof questionId === "string" &&
    (Number.isInteger(selectedAnswer) ||
      (Array.isArray(selectedAnswer) && selectedAnswer.every((n) => Number.isInteger(n))))
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ certId: string }> }
) {
  try {
    const { certId } = await context.params;
    const body = (await request.json().catch(() => null)) as { answers?: unknown } | null;
    const answers = body?.answers;

    if (
      !Array.isArray(answers) ||
      answers.length > MAX_ANSWERS ||
      !answers.every(isAnswerItem) ||
      new Set(answers.map((a) => a.questionId)).size !== answers.length
    ) {
      return NextResponse.json({ error: "Bad request" }, { status: 400 });
    }

    const repo = getFsQuestionRepository(certId);
    const results = answers.map(({ questionId, selectedAnswer }) => {
      const question = repo.getQuestion(questionId);
      const correct = gradeAnswer(question, selectedAnswer);
      return {
        questionId,
        correct,
        correctAnswer: question.answer,
        explanation: question.explanation,
      };
    });

    const solved = results.length;
    const correct = results.filter((r) => r.correct).length;
    const response: SubmitResult = {
      results,
      total: solved,
      solved,
      correct,
      wrong: solved - correct,
    };

    return NextResponse.json(response);
  } catch (err) {
    return handleApiError(err);
  }
}
