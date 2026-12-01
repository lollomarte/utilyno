"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="mx-auto max-w-3xl px-4 pt-6 pb-10 text-center flex flex-col items-center gap-3">
      <div className="album-stripe w-24 rounded-full hidden sm:block" aria-hidden />
      <p className="font-display text-sm uppercase tracking-widest text-muted hidden sm:block">
        Album ufficiale Calciotto di Pippi · ogni lunedì alle 21:00
      </p>
      <Link href="/crediti-foto" className="text-xs text-faint underline">
        Crediti foto delle controfigure
      </Link>
    </footer>
  );
}
