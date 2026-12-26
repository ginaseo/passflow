import { describe, expect, it, beforeAll } from "vitest";
import { join } from "node:path";
import { getFsQuestionRepository } from "./FsQuestionRepository";
import { toPublicQuestion } from "@/lib/questionSanitize";

const DATA_DIR = process.env.PASSFLOW_DATA_DIR ?? join(process.cwd(), "..", "passflow-data", "data");

describe("FsQuestionRepository", () => {
  beforeAll(() => {
    process.env.PASSFLOW_DATA_DIR = DATA_DIR;
  });

  it("loads exam index for jcg", () => {
    const repo = getFsQuestionRepository("jcg");
    const exams = repo.getExamIndex();
    expect(exams.length).toBeGreaterThan(0);
  });

  it("getQuestion returns full question with answer on server", () => {
    const repo = getFsQuestionRepository("jcg");
    const exams = repo.getExamIndex();
    const examId = exams[0]?.examId;
    expect(examId).toBeTruthy();
    const questions = repo.getQuestions({ examId });
    expect(questions.length).toBeGreaterThan(0);
    const q = repo.getQuestion(questions[0].questionId);
    expect(q.answer).toBeDefined();
  });

  it("toPublicQuestion strips answer and explanation", () => {
    const repo = getFsQuestionRepository("jcg");
    const exams = repo.getExamIndex();
    const questions = repo.getQuestions({ examId: exams[0].examId });
    const pub = toPublicQuestion(questions[0]);
    expect(pub).not.toHaveProperty("answer");
    expect(pub).not.toHaveProperty("explanation");
    expect(pub.stem).toBe(questions[0].stem);
  });

  it("getMetadata returns subject counts without loading client", () => {
    const repo = getFsQuestionRepository("jcg");
    const metadata = repo.getMetadata();
    expect(metadata.subjects.length).toBeGreaterThan(0);
    expect(metadata.subjectCounts.all).toBeGreaterThan(0);
  });

  it("throws for missing cert", () => {
    expect(() => getFsQuestionRepository("nonexistent-cert-xyz")).toThrow();
  });

  it("목록에 없는 자격증과 경로가 섞인 값은 거부한다", () => {
    for (const id of ["..", "../data/jcg", "."]) {
      expect(() => getFsQuestionRepository(id)).toThrow("not found");
    }
    const repo = getFsQuestionRepository("jcg");
    expect(() => repo.getQuestions({ examId: "x/../../package" })).toThrow("Exam not found");
  });

  it("같은 회차를 반복해 보내도 한 번만 반환한다", () => {
    const repo = getFsQuestionRepository("jcg");
    const { examId } = repo.getExamIndex()[0];
    expect(repo.getQuestions({ examIds: [examId, examId, examId] })).toHaveLength(
      repo.getQuestions({ examId }).length
    );
  });
});
