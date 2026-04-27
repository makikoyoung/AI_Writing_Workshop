import { NextRequest, NextResponse } from "next/server";
import { callAnthropic } from "@/lib/anthropic";
import {
  DEBATE_HELPER_SYSTEM_PROMPT,
  formatSystemPrompt,
} from "@/lib/prompts";
import {
  containsBlockedWriterLanguage,
  normalizeAssistantReply,
  safeJsonParse,
} from "@/lib/guards";

type DebateRequest = {
  grade?: number;
  claim?: string;
};

type DebateResponse = {
  summary: string;
  counterpoints: Array<{
    title: string;
    body: string;
  }>;
  closingQuestion: string;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DebateRequest;
    const grade = clampGrade(body.grade);
    const claim = (body.claim ?? "").trim();

    if (!claim) {
      return NextResponse.json({ error: "주장이 비어 있어요." }, { status: 400 });
    }

    const rebuttalCount = grade <= 3 ? 1 : grade <= 4 ? 2 : 3;
    const system = formatSystemPrompt(DEBATE_HELPER_SYSTEM_PROMPT, grade);

    const rawReply = await callAnthropic({
      system,
      maxTokens: 500,
      userPrompt: `아이의 주장:
${claim}

지금 해야 할 일:
- 먼저 아이의 주장을 한 문장으로 요약해.
- 그다음 ${rebuttalCount}개의 반박을 친절한 말투로 제시해.
- 각 반박은 아이가 이해할 수 있는 구체적인 상황이나 예시를 담아.
- 절대 글을 대신 고치거나 다시 쓰지 마.
- 절대 "예시 문장:" "이렇게 써봐:" "다음과 같이 쓸 수 있어:"를 쓰지 마.
- 마지막 질문은 정확히 "이 반박 중에 답해보고 싶은 게 있어?"로 해.
- 아래 JSON만 반환해.
{
  "summary": "string",
  "counterpoints": [
    {
      "title": "string",
      "body": "string"
    }
  ],
  "closingQuestion": "string"
}`,
    });

    const normalizedReply = normalizeAssistantReply(rawReply);
    if (containsBlockedWriterLanguage(normalizedReply)) {
      return NextResponse.json(buildFallbackResponse(claim), { status: 200 });
    }

    const parsed = safeJsonParse<DebateResponse>(normalizedReply);

    if (!parsed || !Array.isArray(parsed.counterpoints) || parsed.counterpoints.length === 0) {
      return NextResponse.json(buildFallbackResponse(claim), { status: 200 });
    }

    return NextResponse.json({
      summary: parsed.summary,
      counterpoints: parsed.counterpoints.slice(0, rebuttalCount),
      closingQuestion: parsed.closingQuestion || "이 반박 중에 답해보고 싶은 게 있어?",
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

function buildFallbackResponse(claim: string): DebateResponse {
  return {
    summary: `네 생각은 "${claim.slice(0, 60)}${claim.length > 60 ? "..." : ""}"처럼 들려.`,
    counterpoints: [
      {
        title: "다른 상황도 있을까?",
        body: "모든 사람에게 늘 같은 답이 맞지는 않을 수 있어. 어떤 경우에는 네 주장과 다른 선택이 더 도움이 될 수도 있을지 생각해 보자.",
      },
    ],
    closingQuestion: "이 반박 중에 답해보고 싶은 게 있어?",
  };
}

function clampGrade(grade: number | undefined) {
  const safeGrade = typeof grade === "number" ? grade : NaN;

  if (!Number.isInteger(safeGrade)) {
    return 3;
  }

  return Math.min(Math.max(safeGrade, 1), 6);
}
