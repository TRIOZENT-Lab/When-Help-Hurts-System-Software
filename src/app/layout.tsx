import type { Metadata } from "next";
import type { ReactNode } from "react";
import { QuestProvider } from "@/hooks/use-quest";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "AI Developer Quest",
  description: "Your mission. Your code. Your contribution to AI research.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <QuestProvider>{children}</QuestProvider>
      </body>
    </html>
  );
}
