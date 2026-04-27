"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { saveActivityAsPdf } from "@/lib/pdf";

type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  text: string;
};

type WritingBuddyResponse = {
  reply: string;
  isComplete: boolean;
};

const gradeOptions = [1, 2, 3, 4, 5, 6] as const;

export default function WritingBuddyPage() {
  return (
    <Suspense fallback={<PageFallback title="글쓰기 친구를 준비하고 있어요..." />}>
      <WritingBuddyContent />
    </Suspense>
  );
}

function WritingBuddyContent() {
  const searchParams = useSearchParams();
  const initialGrade = parseGrade(searchParams.get("grade"));
  const [grade, setGrade] = useState<number>(initialGrade);
  const [topicInput, setTopicInput] = useState("");
  const [topic, setTopic] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [answerInput, setAnswerInput] = useState("");
  const [writingDraft, setWritingDraft] = useState("");
  const [targetQuestions, setTargetQuestions] = useState<number>(
    suggestedQuestionCount(initialGrade),
  );
  const [isStarted, setIsStarted] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [error, setError] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  const previewQuestionCount = isStarted ? targetQuestions : suggestedQuestionCount(grade);

  async function startSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextTopic = topicInput.trim();
    if (!nextTopic) {
      setError("오늘 쓰고 싶은 주제를 먼저 적어 주세요.");
      return;
    }

    const nextTarget = suggestedQuestionCount(grade);
    setError("");
    setIsLoading(true);
    setIsStarted(true);
    setIsComplete(false);
    setShowEditor(false);
    setMessages([]);
    setWritingDraft("");
    setTargetQuestions(nextTarget);
    setTopic(nextTopic);

    try {
      const data = await requestWritingBuddy({
        grade,
        topic: nextTopic,
        history: [],
        answeredCount: 0,
        targetQuestions: nextTarget,
      });

      setMessages([
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply,
        },
      ]);
      setIsComplete(data.isComplete);
    } catch (requestError) {
      setIsStarted(false);
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }

  async function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextAnswer = answerInput.trim();
    if (!nextAnswer) {
      setError("답을 한 줄이라도 적어 보면 더 좋은 질문이 이어져요.");
      return;
    }

    const nextHistory = [
      ...messages,
      {
        id: crypto.randomUUID(),
        role: "user" as const,
        text: nextAnswer,
      },
    ];

    const answeredCount = nextHistory.filter((message) => message.role === "user").length;

    setError("");
    setAnswerInput("");
    setMessages(nextHistory);
    setIsLoading(true);

    try {
      const data = await requestWritingBuddy({
        grade,
        topic,
        history: nextHistory,
        answeredCount,
        targetQuestions,
      });

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply,
        },
      ]);
      setIsComplete(data.isComplete);

      if (data.isComplete) {
        setShowEditor(true);
        window.setTimeout(() => {
          editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }

  const answers = messages.filter((message) => message.role === "user");
  const materials = buildMaterialCards(messages);

  return (
    <main className="min-h-screen bg-[var(--color-cream)] px-4 py-6 text-slate-800 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="rounded-[2rem] border border-white/70 bg-white/90 p-5 shadow-[0_18px_60px_rgba(146,173,191,0.18)] backdrop-blur sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <Link href="/" className="text-base font-bold text-sky-700">
                ← 메인으로 돌아가기
              </Link>
              <h1 className="mt-4 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                글쓰기 친구
              </h1>
              <p className="mt-3 text-lg leading-8 text-slate-600">
                AI는 질문만 던질게요. 답을 하다 보면 네 글에 들어갈 생각이 차곡차곡 모여요.
              </p>
            </div>

            <div className="w-full max-w-sm rounded-[1.5rem] bg-sky-50 p-4">
              <label className="block text-base font-bold text-slate-700" htmlFor="grade-select">
                학년
              </label>
              <select
                id="grade-select"
                className="mt-2 h-13 w-full rounded-2xl border border-sky-200 bg-white px-4 text-lg font-bold outline-none focus:border-sky-400"
                value={grade}
                onChange={(event) => setGrade(Number(event.target.value))}
              >
                {gradeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}학년
                  </option>
                ))}
              </select>
              <p className="mt-3 text-base leading-7 text-slate-600">
                이번 활동은 질문 {previewQuestionCount}개 정도로 진행돼요.
              </p>
            </div>
          </div>

          <section className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
            <div className="rounded-[2rem] bg-[linear-gradient(180deg,#fdfefe,#f5fbfd)] p-4 sm:p-6">
              {!isStarted ? (
                <form onSubmit={startSession} className="rounded-[1.75rem] bg-white p-5 shadow-sm">
                  <p className="text-base font-bold uppercase tracking-[0.18em] text-sky-700">
                    Step 1
                  </p>
                  <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
                    오늘 쓰고 싶은 주제는 뭐야?
                  </h2>
                  <p className="mt-3 text-lg leading-8 text-slate-600">
                    한 줄로 편하게 적어도 괜찮아요. 재미있었던 일, 좋아하는 곳, 기억에 남는
                    사람도 좋아요.
                  </p>
                  <input
                    className="mt-5 h-14 w-full rounded-2xl border border-slate-200 bg-[var(--color-cream)] px-4 outline-none transition focus:border-sky-400"
                    placeholder="예: 오늘 운동회에서 있었던 일"
                    value={topicInput}
                    onChange={(event) => setTopicInput(event.target.value)}
                  />
                  <button
                    type="submit"
                    className="mt-5 inline-flex h-14 items-center justify-center rounded-2xl bg-sky-500 px-6 text-lg font-bold text-white transition hover:bg-sky-600"
                    disabled={isLoading}
                  >
                    {isLoading ? "질문을 준비하는 중..." : "질문 시작하기"}
                  </button>
                </form>
              ) : (
                <>
                  <div className="rounded-[1.75rem] bg-white p-5 shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-base font-bold text-sky-700">오늘의 주제</p>
                        <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{topic}</h2>
                      </div>
                      <div className="min-w-52">
                        <div className="mb-2 flex items-center justify-between text-base font-bold text-slate-600">
                          <span>질문 진행</span>
                          <span>
                            {Math.min(answers.length, targetQuestions)} / {targetQuestions}
                          </span>
                        </div>
                        <div className="h-3 rounded-full bg-slate-100">
                          <div
                            className="h-3 rounded-full bg-[linear-gradient(90deg,#8ccfe0,#ffd97d)] transition-all"
                            style={{
                              width: `${Math.min((answers.length / targetQuestions) * 100, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-4 rounded-[1.75rem] bg-white p-4 shadow-sm sm:p-5">
                    {messages.map((message) => (
                      <ChatBubble key={message.id} role={message.role} text={message.text} />
                    ))}

                    {isLoading ? (
                      <div className="max-w-[85%] rounded-[1.5rem] rounded-bl-md bg-sky-100 px-5 py-4 text-lg font-bold text-sky-900">
                        다음 질문을 생각하고 있어요...
                      </div>
                    ) : null}

                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={submitAnswer} className="mt-5 rounded-[1.75rem] bg-white p-5 shadow-sm">
                    <label className="block text-lg font-bold text-slate-800" htmlFor="answer-input">
                      네 답을 적어 보자
                    </label>
                    <textarea
                      id="answer-input"
                      className="mt-3 min-h-32 w-full rounded-[1.5rem] border border-slate-200 bg-[var(--color-cream)] px-4 py-3 outline-none transition focus:border-sky-400"
                      placeholder="생각나는 걸 편하게 적어도 괜찮아."
                      value={answerInput}
                      onChange={(event) => setAnswerInput(event.target.value)}
                      disabled={isLoading || isComplete}
                    />
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-base leading-7 text-slate-500">
                        AI는 글을 대신 써주지 않고, 네 생각을 더 꺼낼 수 있게 도와줄 거야.
                      </p>
                      <button
                        type="submit"
                        className="inline-flex h-14 items-center justify-center rounded-2xl bg-slate-900 px-6 text-lg font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-300"
                        disabled={isLoading || isComplete}
                      >
                        답 보내기
                      </button>
                    </div>
                  </form>
                </>
              )}

              {error ? (
                <div className="mt-5 rounded-[1.5rem] border border-rose-200 bg-rose-50 px-5 py-4 text-base leading-7 text-rose-700">
                  {error}
                </div>
              ) : null}
            </div>

            <aside className="space-y-5">
              <div className="rounded-[2rem] bg-[linear-gradient(180deg,#fff7dc,#fffefb)] p-5 shadow-sm">
                <p className="text-base font-bold uppercase tracking-[0.18em] text-amber-600">
                  글쓰기 규칙
                </p>
                <ul className="mt-4 space-y-3 text-lg leading-8 text-slate-700">
                  <li>AI는 문장을 대신 만들어 주지 않아요.</li>
                  <li>대신 질문을 하면서 네 머릿속 생각을 꺼내 줘요.</li>
                  <li>마지막 글은 꼭 네 손으로 직접 써 보자.</li>
                </ul>
              </div>

              <div className="rounded-[2rem] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-extrabold text-slate-900">글쓰기 재료 모음</h3>
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-base font-bold text-sky-700">
                    {materials.length}개
                  </span>
                </div>
                <p className="mt-3 text-base leading-7 text-slate-600">
                  질문이 모두 끝나면 여기에서 네 생각을 모아 볼 수 있어.
                </p>

                {isComplete ? (
                  <div className="mt-5 space-y-3">
                    {materials.map((material, index) => (
                      <div
                        key={`${material.title}-${index}`}
                        className="rounded-[1.5rem] border border-sky-100 bg-sky-50/70 p-4"
                      >
                        <p className="text-base font-bold text-sky-700">질문 {index + 1}</p>
                        <p className="mt-2 text-lg font-bold text-slate-800">{material.title}</p>
                        <p className="mt-2 text-base leading-7 text-slate-600">{material.summary}</p>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="mt-2 inline-flex h-14 w-full items-center justify-center rounded-2xl bg-amber-400 px-6 text-lg font-bold text-slate-900 transition hover:bg-amber-300"
                      onClick={() => {
                        setShowEditor(true);
                        editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      이제 글을 써볼까?
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 rounded-[1.5rem] border border-dashed border-slate-200 px-4 py-5 text-base leading-7 text-slate-500">
                    질문이 끝나면 네 답이 짧은 재료 카드로 정리될 거야.
                  </div>
                )}
              </div>
            </aside>
          </section>

          {showEditor ? (
            <section
              ref={editorRef}
              className="mt-8 rounded-[2rem] bg-[linear-gradient(180deg,#f9fdff,#fffdf6)] p-5 shadow-sm sm:p-6"
            >
              <p className="text-base font-bold uppercase tracking-[0.18em] text-sky-700">Step 2</p>
              <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start">
                <div className="w-full rounded-[1.75rem] bg-white p-5 shadow-sm lg:max-w-sm">
                  <h3 className="text-2xl font-extrabold text-slate-900">쓰면서 확인해 보기</h3>
                  <ul className="mt-4 space-y-3 text-lg leading-8 text-slate-700">
                    <li>처음에는 어떤 이야기를 쓰는지 알려 줄까?</li>
                    <li>가운데에는 기억나는 장면과 느낌을 넣어 볼까?</li>
                    <li>마지막에는 지금 남은 생각을 적어 볼까?</li>
                  </ul>
                </div>

                <div className="w-full rounded-[1.75rem] bg-white p-5 shadow-sm">
                  <label className="block text-2xl font-extrabold text-slate-900" htmlFor="writing-draft">
                    내가 직접 쓰는 글
                  </label>
                  <p className="mt-3 text-lg leading-8 text-slate-600">
                    재료 모음을 보면서 천천히 써 보자. 완벽하지 않아도 괜찮아.
                  </p>
                  <textarea
                    id="writing-draft"
                    className="mt-4 min-h-[320px] w-full rounded-[1.5rem] border border-slate-200 bg-[var(--color-cream)] px-4 py-4 outline-none transition focus:border-sky-400"
                    placeholder="여기에 네 글을 직접 써 보자."
                    value={writingDraft}
                    onChange={(event) => setWritingDraft(event.target.value)}
                  />
                  <div className="mt-3 text-right text-base font-bold text-slate-500">
                    {writingDraft.trim().length}자
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          <div className="mt-8 flex flex-col gap-4 rounded-[1.75rem] border border-dashed border-slate-200 bg-white/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-bold text-slate-800">오늘 한 활동을 PDF로 저장하기</p>
              <p className="mt-1 text-base leading-7 text-slate-600">
                버튼을 누르면 인쇄 창이 열리고, 브라우저에서 PDF로 저장할 수 있어요.
              </p>
            </div>
            <button
              type="button"
              className="inline-flex h-14 items-center justify-center rounded-2xl bg-slate-900 px-6 text-lg font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-300"
              disabled={!isStarted}
              onClick={() =>
                saveActivityAsPdf({
                  title: "글쓰기 친구 활동",
                  filename: "writing-buddy-activity",
                  subtitle: `${grade}학년 · ${topic || "주제 미정"}`,
                  sections: [
                    {
                      heading: "오늘의 주제",
                      lines: [topic || "주제를 입력하지 않았어요."],
                    },
                    {
                      heading: "AI 질문과 나의 답",
                      lines:
                        messages.length > 0
                          ? messages.map((message) =>
                              message.role === "assistant"
                                ? `AI 질문: ${message.text}`
                                : `내 답: ${message.text}`,
                            )
                          : ["아직 기록이 없어요."],
                    },
                    {
                      heading: "글쓰기 재료 모음",
                      lines:
                        materials.length > 0
                          ? materials.map(
                              (material, index) =>
                                `${index + 1}. ${material.title} - ${material.summary}`,
                            )
                          : ["아직 재료가 모이지 않았어요."],
                    },
                    {
                      heading: "내가 직접 쓴 글",
                      lines: [writingDraft || "아직 작성한 글이 없어요."],
                    },
                  ],
                })
              }
            >
              오늘 한 활동을 PDF로 저장하기
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function PageFallback({ title }: { title: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-cream)] px-4 py-10">
      <div className="rounded-[2rem] bg-white px-8 py-7 text-center shadow-[0_18px_60px_rgba(146,173,191,0.18)]">
        <p className="text-xl font-bold text-slate-800">{title}</p>
      </div>
    </main>
  );
}

async function requestWritingBuddy(payload: {
  grade: number;
  topic: string;
  history: ChatMessage[];
  answeredCount: number;
  targetQuestions: number;
}): Promise<WritingBuddyResponse> {
  const response = await fetch("/api/writing-buddy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as WritingBuddyResponse & { error?: string };

  if (!response.ok) {
    throw new Error(data.error ?? "질문을 불러오지 못했어요.");
  }

  return data;
}

function ChatBubble({ role, text }: { role: "assistant" | "user"; text: string }) {
  const isAssistant = role === "assistant";

  return (
    <div className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[88%] rounded-[1.5rem] px-5 py-4 text-lg leading-8 shadow-sm ${
          isAssistant
            ? "rounded-bl-md bg-sky-100 text-sky-950"
            : "rounded-br-md bg-amber-100 text-slate-900"
        }`}
      >
        <p className="mb-2 text-base font-bold opacity-75">{isAssistant ? "AI 질문" : "내 답"}</p>
        <p className="whitespace-pre-wrap">{text}</p>
      </div>
    </div>
  );
}

function suggestedQuestionCount(grade: number) {
  if (grade <= 3) {
    return 5;
  }

  if (grade <= 5) {
    return 6;
  }

  return 7;
}

function buildMaterialCards(messages: ChatMessage[]) {
  const assistantQuestions = messages.filter(
    (message) =>
      message.role === "assistant" && !message.text.includes("이제 글을 쓸 준비가 됐어!"),
  );
  const userAnswers = messages.filter((message) => message.role === "user");

  return userAnswers.map((answer, index) => ({
    title: shortenQuestion(assistantQuestions[index]?.text ?? `생각 ${index + 1}`),
    summary: summarizeAnswer(answer.text),
  }));
}

function summarizeAnswer(text: string) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return "아직 답이 비어 있어요.";
  }

  const parts = cleaned
    .split(/[.!?]\s*|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const summary = parts.slice(0, 2).join(" / ");
  return summary.length > 68 ? `${summary.slice(0, 68)}...` : summary;
}

function shortenQuestion(question: string) {
  const compact = question.replace(/\s+/g, " ").trim();
  return compact.length > 34 ? `${compact.slice(0, 34)}...` : compact;
}

function parseGrade(value: string | null) {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 6) {
    return parsed;
  }

  return 3;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
}
