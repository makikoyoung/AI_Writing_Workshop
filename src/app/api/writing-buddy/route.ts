import { NextRequest, NextResponse } from "next/server";
import { callAnthropic } from "@/lib/anthropic";
import {
  formatSystemPrompt,
  GUARDRAIL_RESPONSE,
  WRITING_BUDDY_SYSTEM_PROMPT,
} from "@/lib/prompts";
import {
  containsBlockedWriterLanguage,
  isWriteForMeRequest,
  normalizeAssistantReply,
} from "@/lib/guards";

type ChatMessage = {
  role: "assistant" | "user";
  text: string;
};

type WritingBuddyRequest = {
  grade?: number;
  topic?: string;
  history?: ChatMessage[];
  answeredCount?: number;
  targetQuestions?: number;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as WritingBuddyRequest;
    const grade = clampGrade(body.grade);
    const topic = (body.topic ?? "").trim();
    const history = Array.isArray(body.history) ? body.history : [];
    const answeredCount = typeof body.answeredCount === "number" ? body.answeredCount : 0;
    const targetQuestions =
      typeof body.targetQuestions === "number" ? Math.min(Math.max(body.targetQuestions, 5), 7) : 5;

    if (!topic) {
      return NextResponse.json({ error: "주제가 비어 있어요." }, { status: 400 });
    }

    const latestUserMessage = [...history]
      .reverse()
      .find((message) => message.role === "user")
      ?.text.trim();

    if (latestUserMessage && isWriteForMeRequest(latestUserMessage)) {
      return NextResponse.json({
        reply: GUARDRAIL_RESPONSE,
        isComplete: false,
      });
    }

    const system = formatSystemPrompt(WRITING_BUDDY_SYSTEM_PROMPT, grade);
    const transcript =
      history.length > 0
        ? history
            .map((message) => `${message.role === "assistant" ? "AI" : "아이"}: ${message.text}`)
            .join("\n")
        : "아직 대화 없음";

    const rawReply = await callAnthropic({
      system,
      maxTokens: 220,
      userPrompt: `오늘 쓰고 싶은 주제: ${topic}
질문 목표 개수: ${targetQuestions}
지금까지 아이가 답한 개수: ${answeredCount}

대화 기록:
${transcript}

지금 해야 할 일:
- 아직 질문이 남아 있으면 질문은 딱 1개만 해.
- 질문은 짧고 구체적으로 해.
- 오감과 감정에 관한 질문을 골고루 섞어.
- 아이가 "그냥 글 써줘" 같은 부탁을 하면 정확히 "글은 네가 쓰는 거야. 대신 어떤 부분이 어려운지 알려줄래?"라고 말해.
- ${answeredCount >= targetQuestions ? "새 질문을 하지 말고" : "현재 차례에 맞는 다음 질문을 하고"} ${answeredCount >= targetQuestions ? '정확히 "이제 글을 쓸 준비가 됐어!" 문장을 포함한 짧은 격려로 마무리해.' : "한 번에 하나의 질문만 남겨."}
- 절대 "예시 문장:" "이렇게 써봐:" "다음과 같이 쓸 수 있어:"를 쓰지 마.`,
    });

    const normalizedReply = normalizeAssistantReply(rawReply);
    const blockedReply = containsBlockedWriterLanguage(normalizedReply);
    const safeReply = blockedReply ? GUARDRAIL_RESPONSE : normalizedReply;
    const isComplete =
      answeredCount >= targetQuestions && safeReply.includes("이제 글을 쓸 준비가 됐어!");

    return NextResponse.json({
      reply: safeReply,
      isComplete,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "AI와 연결하는 동안 문제가 생겼어요.",
      },
      { status: 500 },
    );
  }
}

function clampGrade(grade: number | undefined) {
  const safeGrade = typeof grade === "number" ? grade : NaN;

  if (!Number.isInteger(safeGrade)) {
    return 3;
  }

  return Math.min(Math.max(safeGrade, 1), 6);
}
