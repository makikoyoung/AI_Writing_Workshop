"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { saveActivityAsPdf } from "@/lib/pdf";

type Counterpoint = {
  title: string;
  body: string;
};

type DebateResult = {
  summary: string;
  counterpoints: Counterpoint[];
  closingQuestion: string;
};

const gradeOptions = [1, 2, 3, 4, 5, 6] as const;

export default function DebateHelperPage() {
  return (
    <Suspense fallback={<PageFallback title="반박 도우미를 준비하고 있어요..." />}>
      <DebateHelperContent />
    </Suspense>
  );
}

function DebateHelperContent() {
  const searchParams = useSearchParams();
  const initialGrade = parseGrade(searchParams.get("grade"));
  const [grade, setGrade] = useState<number>(initialGrade);
  const [claim, setClaim] = useState("");
  const [result, setResult] = useState<DebateResult | null>(null);
  const [responses, setResponses] = useState<string[]>([]);
  const [finalDraft, setFinalDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function getCounterpoints() {
    if (!claim.trim()) {
      setError("먼저 네 주장을 적어 주세요.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/debate-helper", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          grade,
          claim,
        }),
      });

      const data = (await response.json()) as DebateResult & { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "반박을 불러오지 못했어요.");
      }

      setResult(data);
      setResponses(Array.from({ length: data.counterpoints.length }, () => ""));
      setFinalDraft("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--color-cream)] px-4 py-6 text-slate-800 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-6xl">
        <div className="rounded-[2rem] border border-white/70 bg-white/90 p-5 shadow-[0_18px_60px_rgba(146,173,191,0.18)] backdrop-blur sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <Link href="/" className="text-base font-bold text-sky-700">
                ← 메인으로 돌아가기
              </Link>
              <h1 className="mt-4 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                반박 도우미
              </h1>
              <p className="mt-3 text-lg leading-8 text-slate-600">
                내 주장에 다른 생각을 붙여 보자. 더 튼튼한 글은 반대 의견을 만나면서 자라요.
              </p>
            </div>

            <div className="w-full max-w-sm rounded-[1.5rem] bg-amber-50 p-4">
              <label className="block text-base font-bold text-slate-700" htmlFor="debate-grade-select">
                학년
              </label>
              <select
                id="debate-grade-select"
                className="mt-2 h-13 w-full rounded-2xl border border-amber-200 bg-white px-4 text-lg font-bold outline-none focus:border-amber-400"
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
                학년에 따라 반박 개수가 1개에서 3개까지 달라져요.
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-5">
            <StepCard
              number={1}
              title="내 주장 적기"
              description="먼저 네 생각을 글로 써 보자. 짧아도 괜찮아."
              accent="sky"
            >
              <textarea
                className="mt-4 min-h-44 w-full rounded-[1.5rem] border border-slate-200 bg-[var(--color-cream)] px-4 py-4 outline-none transition focus:border-sky-400"
                placeholder="예: 학교에 휴대폰을 가지고 가면 안 된다고 생각해. 수업에 집중하기 어려워질 수 있기 때문이야."
                value={claim}
                onChange={(event) => setClaim(event.target.value)}
              />
            </StepCard>

            <StepCard
              number={2}
              title="AI에게 반박받기"
              description="공격이 아니라 다른 시각을 받아 보는 단계야."
              accent="yellow"
            >
              <button
                type="button"
                className="mt-4 inline-flex h-14 items-center justify-center rounded-2xl bg-amber-400 px-6 text-lg font-bold text-slate-900 transition hover:bg-amber-300 disabled:bg-amber-200"
                onClick={getCounterpoints}
                disabled={isLoading}
              >
                {isLoading ? "반박을 생각하는 중..." : "AI에게 반박받기"}
              </button>

              {result ? (
                <div className="mt-5 rounded-[1.5rem] bg-white p-5 shadow-sm">
                  <p className="text-base font-bold text-amber-600">AI가 먼저 이해한 내 주장</p>
                  <p className="mt-2 text-lg leading-8 text-slate-700">{result.summary}</p>

                  <div className="mt-5 space-y-4">
                    {result.counterpoints.map((counterpoint, index) => (
                      <div
                        key={`${counterpoint.title}-${index}`}
                        className="rounded-[1.5rem] border border-amber-100 bg-amber-50/70 p-4"
                      >
                        <p className="text-base font-bold text-amber-700">반박 {index + 1}</p>
                        <p className="mt-2 text-lg font-bold text-slate-800">{counterpoint.title}</p>
                        <p className="mt-2 text-base leading-7 text-slate-600">{counterpoint.body}</p>
                      </div>
                    ))}
                  </div>

                  <p className="mt-5 text-lg font-bold text-slate-800">{result.closingQuestion}</p>
                </div>
              ) : null}
            </StepCard>

            <StepCard
              number={3}
              title="내 재반박 쓰기"
              description="각 반박에 대해 내가 어떻게 생각하는지 차분하게 적어 보자."
              accent="sky"
            >
              {result ? (
                <div className="mt-4 space-y-4">
                  {result.counterpoints.map((counterpoint, index) => (
                    <div key={`${counterpoint.title}-reply-${index}`} className="rounded-[1.5rem] bg-white p-5 shadow-sm">
                      <p className="text-base font-bold text-sky-700">
                        반박 {index + 1}에 대한 내 답
                      </p>
                      <p className="mt-2 text-lg font-bold text-slate-800">{counterpoint.title}</p>
                      <textarea
                        className="mt-4 min-h-28 w-full rounded-[1.5rem] border border-slate-200 bg-[var(--color-cream)] px-4 py-3 outline-none transition focus:border-sky-400"
                        placeholder="이 반박에 대한 내 생각을 적어 보자."
                        value={responses[index] ?? ""}
                        onChange={(event) =>
                          setResponses((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? event.target.value : item,
                            ),
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-[1.5rem] border border-dashed border-slate-200 px-4 py-5 text-base leading-7 text-slate-500">
                  먼저 AI의 반박을 받아 보면 여기에서 하나씩 답해 볼 수 있어.
                </div>
              )}
            </StepCard>

            <StepCard
              number={4}
              title="최종본 다듬기"
              description="처음 글과 반박, 재반박을 모두 보고 내 생각을 다시 정리해 보자."
              accent="yellow"
            >
              <textarea
                className="mt-4 min-h-56 w-full rounded-[1.5rem] border border-slate-200 bg-[var(--color-cream)] px-4 py-4 outline-none transition focus:border-amber-400"
                placeholder="여기에 최종본을 직접 써 보자."
                value={finalDraft}
                onChange={(event) => setFinalDraft(event.target.value)}
                disabled={!result}
              />
            </StepCard>
          </div>

          {error ? (
            <div className="mt-5 rounded-[1.5rem] border border-rose-200 bg-rose-50 px-5 py-4 text-base leading-7 text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="mt-8 flex flex-col gap-4 rounded-[1.75rem] border border-dashed border-slate-200 bg-white/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-bold text-slate-800">오늘 한 활동을 PDF로 저장하기</p>
              <p className="mt-1 text-base leading-7 text-slate-600">
                내 주장부터 최종본까지 한 번에 묶어서 보관할 수 있어요.
              </p>
            </div>
            <button
              type="button"
              className="inline-flex h-14 items-center justify-center rounded-2xl bg-slate-900 px-6 text-lg font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-300"
              disabled={!claim.trim()}
              onClick={() =>
                saveActivityAsPdf({
                  title: "반박 도우미 활동",
                  filename: "debate-helper-activity",
                  subtitle: `${grade}학년`,
                  sections: [
                    {
                      heading: "처음 주장",
                      lines: [claim || "아직 적지 않았어요."],
                    },
                    {
                      heading: "AI의 요약과 반박",
                      lines:
                        result
                          ? [
                              `요약: ${result.summary}`,
                              ...result.counterpoints.map(
                                (counterpoint, index) =>
                                  `반박 ${index + 1}: ${counterpoint.title} - ${counterpoint.body}`,
                              ),
                              result.closingQuestion,
                            ]
                          : ["아직 AI 반박을 받지 않았어요."],
                    },
                    {
                      heading: "내 재반박",
                      lines:
                        responses.length > 0
                          ? responses.map((response, index) => `답 ${index + 1}: ${response || "미작성"}`)
                          : ["아직 재반박을 적지 않았어요."],
                    },
                    {
                      heading: "최종본",
                      lines: [finalDraft || "아직 최종본을 적지 않았어요."],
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

function StepCard({
  number,
  title,
  description,
  accent,
  children,
}: {
  number: number;
  title: string;
  description: string;
  accent: "sky" | "yellow";
  children: ReactNode;
}) {
  const badgeClass = accent === "sky" ? "bg-sky-500" : "bg-amber-400 text-slate-900";
  const backgroundClass = accent === "sky" ? "bg-sky-50/60" : "bg-amber-50/60";

  return (
    <section className={`rounded-[2rem] p-5 shadow-sm ${backgroundClass}`}>
      <div className="flex items-start gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold text-white ${badgeClass}`}
        >
          {number}
        </div>
        <div className="w-full">
          <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
          <p className="mt-2 text-lg leading-8 text-slate-600">{description}</p>
          {children}
        </div>
      </div>
    </section>
  );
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
