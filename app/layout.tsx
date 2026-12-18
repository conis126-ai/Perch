import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Perch · 콘텐츠 작업 보드",
  description: "콘텐츠 아이디어부터 업로드까지 한눈에 관리하는 보드",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
