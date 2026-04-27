import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Nanum_Gothic } from "next/font/google";
import "./globals.css";

const nanumGothic = Nanum_Gothic({
  variable: "--font-nanum-gothic",
  subsets: ["latin"],
  weight: ["400", "700", "800"],
});

export const metadata: Metadata = {
  title: "AI와 함께 쓰는 글쓰기",
  description: "AI는 질문과 반박으로 돕고, 아이는 스스로 글을 쓰는 초등 글쓰기 학습 웹사이트",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="ko" className={`${nanumGothic.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
