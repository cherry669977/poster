import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "活动海报工作台",
  description: "在线录入活动，一键生成多样式打印海报。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
