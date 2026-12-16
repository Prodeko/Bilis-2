import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { Sidebar } from "@ui/Sidebar";

import "@/styles/globals.css";
import { FEATURES } from "@common/utils/features";
import { getCurrentSeason } from "@server/db/seasons";

interface Props {
  children: ReactNode;
}

export const metadata: Metadata = {
  title: "Biliskilke 2.0",
};

export default async function RootLayout({ children }: Props) {
  const currentSeason = await getCurrentSeason().then((s) => s?.toJSON());
  const cookieStore = cookies();
  const isEnabled = (name: string) => cookieStore.get(name)?.value === "true";
  return (
    <html lang="en">
      <body className="grid grid-cols-[auto_minmax(0,_1fr)]">
        <Sidebar
          currentSeason={currentSeason}
          initialSettings={{
            nineBall: isEnabled(FEATURES.nineBall.cookie),
            bracket: isEnabled(FEATURES.bracket.cookie),
          }}
        />
        <main className="h-screen bg-gradient-to-tr from-primary-900 to-slate-500">
          {children}
        </main>
      </body>
    </html>
  );
}

export const dynamic = "force-dynamic";
