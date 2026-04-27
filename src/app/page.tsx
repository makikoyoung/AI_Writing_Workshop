"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveActivityAsPdf } from "@/lib/pdf";

const gradeOptions = [1, 2, 3, 4, 5, 6] as const;

export default function HomePage() {
  const router = useRouter();
  const [grade, setGrade] = useState<number>(3);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--color-cream)] px-5 py-8 text-slate-800 sm:px-8 lg:px-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(168,213,226,0.55),_transparent_34%),radial-gradient(circle_at_bottom_right,_rgba(255,217,125,0.45),_transparent_28%)]" />

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl flex-col justify-between">
        <section className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-[0_20px_80px_rgba(138,167,190,0.18)] backdrop-blur sm:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center rounded-full bg-sky-100 px-4 py-2 text-base font-bold text-sky-800">
                스스로 생각하고, 스스로 쓰는 글쓰기
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                AI와 함께 쓰는 글쓰기
              </h1>
              <p className="mt-4 max-w-2xl text-xl leading-9 text-slate-700">
                AI는 너에게 질문할 뿐이야. 글은 네가 쓰는 거야.
              </p>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
                막막한 주제를 꺼내 보거나, 내 생각을 더 깊게 다듬어 보자.
                AI는 대신 써주지 않고 네 생각을 끌어내는 친구가 되어 줄 거야.
              </p>
            </div>

            <div className="w-full max-w-sm rounded-[1.75rem] bg-[linear-gradient(180deg,rgba(168,213,226,0.28),rgba(255,217,125,0.28))] p-5">
              <label className="block text-lg font-bold text-slate-800" htmlFor="grade">
                학년 선택
              </label>
              <p className="mt-2 text-base leading-7 text-slate-600">
                선택한 학년에 맞춰 질문과 반박의 깊이가 달라져요.
              </p>
              <select
                id="grade"
                className="mt-4 h-14 w-full rounded-2xl border border-sky-200 bg-white px-4 text-lg font-bold text-slate-800 outline-none ring-0 transition focus:border-sky-400"
                value={grade}
                onChange={(event) => setGrade(Number(event.target.value))}
              >
                {gradeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}학년
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="mt-4 text-base font-bold text-sky-700 underline decoration-2 underline-offset-4"
                onClick={() => setIsGuideOpen(true)}
              >
                선생님(부모님)을 위한 안내
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <ActionCard
              title="글쓰기 친구"
              subtitle="무엇을 쓸지 막막할 때"
              description="오늘 쓰고 싶은 주제를 말하면 AI가 차근차근 질문을 던져 생각을 꺼내 줘요."
              accent="sky"
              onClick={() => router.push(`/writing-buddy?grade=${grade}`)}
            />
            <ActionCard
              title="반박 도우미"
              subtitle="내 생각을 더 깊게 만들고 싶을 때"
              description="내 주장에 대한 다른 시각을 받아 보고, 다시 답하면서 더 단단한 생각으로 바꿔요."
              accent="yellow"
              onClick={() => router.push(`/debate-helper?grade=${grade}`)}
            />
          </div>

          <div className="mt-10 flex flex-col gap-4 rounded-[1.75rem] border border-dashed border-sky-200 bg-sky-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-bold text-slate-800">오늘 활동을 시작하기 전에</p>
              <p className="mt-1 text-base leading-7 text-slate-600">
                아이가 직접 말하고 직접 쓰는 구조예요. 정답을 찾기보다 생각을 키우는 데
                집중해 주세요.
              </p>
            </div>
            <button
              type="button"
              className="inline-flex h-14 items-center justify-center rounded-2xl bg-slate-900 px-6 text-lg font-bold text-white transition hover:-translate-y-0.5 hover:bg-slate-800"
              onClick={() =>
                saveActivityAsPdf({
                  title: "AI와 함께 쓰는 글쓰기",
                  filename: "ai-writing-intro",
                  subtitle: `${grade}학년 기준 안내`,
                  sections: [
                    {
                      heading: "사이트 소개",
                      lines: [
                        "AI는 글을 대신 써주지 않습니다.",
                        "아이 스스로 생각하고 쓸 수 있도록 질문과 반박으로 돕습니다.",
                      ],
                    },
                    {
                      heading: "선택한 학년",
                      lines: [`${grade}학년`],
                    },
                    {
                      heading: "활동 메뉴",
                      lines: ["글쓰기 친구", "반박 도우미"],
                    },
                  ],
                })
              }
            >
              오늘 한 활동을 PDF로 저장하기
            </button>
          </div>
        </section>

        <footer className="mt-8 flex flex-col gap-3 px-1 pb-2 text-base text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>하늘색의 차분함과 노란색의 따뜻함을 담은 글쓰기 연습 공간</p>
          <Link className="font-bold text-sky-700" href="/writing-buddy?grade=3">
            바로 시작해 보기
          </Link>
        </footer>
      </div>

      {isGuideOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-5">
          <div className="w-full max-w-xl rounded-[2rem] bg-white p-7 shadow-2xl">
            <h2 className="text-2xl font-extrabold text-slate-900">선생님(부모님)을 위한 안내</h2>
            <p className="mt-4 text-lg leading-8 text-slate-700">
              이 사이트는 AI가 글을 대신 써주지 않습니다. 아이가 스스로 생각하고 쓸 수
              있도록 돕는 도구입니다.
            </p>
            <button
              type="button"
              className="mt-6 inline-flex h-14 items-center justify-center rounded-2xl bg-sky-500 px-6 text-lg font-bold text-white transition hover:bg-sky-600"
              onClick={() => setIsGuideOpen(false)}
            >
              확인했어요
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

type ActionCardProps = {
  title: string;
  subtitle: string;
  description: string;
  accent: "sky" | "yellow";
  onClick: () => void;
};

function ActionCard({ title, subtitle, description, accent, onClick }: ActionCardProps) {
  const accentStyles =
    accent === "sky"
      ? "from-sky-200 via-sky-100 to-white shadow-[0_20px_60px_rgba(102,166,192,0.18)]"
      : "from-amber-200 via-yellow-100 to-white shadow-[0_20px_60px_rgba(221,181,83,0.18)]";

  const badgeStyles = accent === "sky" ? "bg-sky-600 text-white" : "bg-amber-500 text-white";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group rounded-[2rem] bg-[linear-gradient(135deg,var(--tw-gradient-stops))] p-6 text-left transition hover:-translate-y-1 ${accentStyles}`}
    >
      <span className={`inline-flex rounded-full px-4 py-2 text-base font-bold ${badgeStyles}`}>
        {subtitle}
      </span>
      <h2 className="mt-5 text-3xl font-extrabold text-slate-900">{title}</h2>
      <p className="mt-4 text-lg leading-8 text-slate-700">{description}</p>
      <div className="mt-7 inline-flex items-center rounded-2xl bg-white px-5 py-3 text-lg font-bold text-slate-900 transition group-hover:bg-slate-900 group-hover:text-white">
        활동 시작하기
      </div>
    </button>
  );
}
