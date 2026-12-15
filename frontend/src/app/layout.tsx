import { Metadata } from "next";
import { Suspense } from "react";
import "./global.css"
import { cookies } from "next/headers";
import Link from "next/link";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b-4 border-brand-tertiary bg-brand-main text-white">
          <nav className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <ul className="flex items-center gap-5">
              <li><Link className="font-semibold transition-colors hover:text-brand-secondary" href="/">Accueil</Link></li>
              <li><Link className="font-semibold transition-colors hover:text-brand-secondary" href="/drops">Drops</Link></li>
            </ul>
          </nav>
        </header>
        <Suspense fallback={<main className="page-container"><p className="text-muted">Chargement…</p></main>}>
          {children}
        </Suspense>
      </body>
    </html>
  );
}