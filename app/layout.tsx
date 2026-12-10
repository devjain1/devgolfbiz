import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fairway — Golf lessons that fit your game",
  description:
    "Find your coach, book a lesson, and play with more confidence. Personal golf coaching for every level.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
