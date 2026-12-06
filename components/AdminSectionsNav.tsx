"use client";

import Link from "next/link";

export default function AdminSectionsNav({ review = false }: { review?: boolean }) {
  const root = review ? "/review" : "/admin";
  return <nav className="mb-7 flex flex-wrap gap-2">
    <Link href={root} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-black uppercase text-zinc-300">Quiz</Link>
    <Link href={`${root}/crossword`} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-black uppercase text-zinc-300">Crossword</Link>
    <Link href={`${root}/logic-grid`} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-black uppercase text-zinc-300">Logic Grid</Link>
    <Link href={`${root}/wavelength`} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-black uppercase text-zinc-300">Telepathy</Link>
    <Link href={`${root}/flock`} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-black uppercase text-zinc-300">Think Like Flock</Link>
  </nav>;
}
