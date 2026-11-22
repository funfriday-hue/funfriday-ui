"use client";

import { Check, Grid3X3 } from "lucide-react";
import { useEffect, useState } from "react";

type Progress = { bestProgressPercent: number; completed: boolean };
type Puzzle = { id: number; title: string; clueCount: number };
type Payload = { puzzles: Puzzle[]; progress: Record<string, Progress> };

export default function LogicGridPuzzleCatalogue({
  onSelect,
}: {
  onSelect: (id: number) => void;
}) {
  const [data, setData] = useState<Payload>({ puzzles: [], progress: {} });
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      const base = window.location.hostname === "localhost" ? "http://localhost:8080/api" : "/api";
      const playerId = document.cookie.match(/(?:^|; )playerId=([^;]+)/)?.[1];
      const query = playerId ? `?playerId=${encodeURIComponent(decodeURIComponent(playerId))}` : "";

      setLoading(true);
      Promise.all([
        fetch(`${base}/logic-grids${query}`, { credentials: "include" }),
        fetch(`${base}/auth/me`, { credentials: "include" }),
      ])
        .then(async ([catalogueResponse, accountResponse]) => {
          if (!catalogueResponse.ok) throw new Error("Unable to load Logic Grid puzzles.");
          const [payload, account] = await Promise.all([
            catalogueResponse.json() as Promise<Payload>,
            accountResponse.ok ? accountResponse.json() as Promise<{ signedIn?: boolean }> : Promise.resolve({ signedIn: false }),
          ]);
          return { payload, signedIn: account.signedIn === true };
        })
        .then(({ payload, signedIn: accountSignedIn }) => {
          if (!cancelled) {
            setData(payload);
            setSignedIn(accountSignedIn);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setData({ puzzles: [], progress: {} });
            setSignedIn(false);
          }
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    };

    load();
    window.addEventListener("funfriday-auth-updated", load);
    return () => {
      cancelled = true;
      window.removeEventListener("funfriday-auth-updated", load);
    };
  }, []);

  return (
    <section className="mx-auto mt-8 max-w-5xl">
      <div className="border-b border-white/10 pb-3">
        <p className="text-[10px] font-black uppercase tracking-[.26em] text-cyan-300">Logic Grid catalogue</p>
        <h2 className="mt-1 text-2xl font-black uppercase sm:text-3xl">Choose a puzzle</h2>
      </div>
      <div className="mt-3 grid gap-2">
        {loading ? <div className="h-20 animate-pulse rounded-2xl bg-white/5" /> : data.puzzles.slice(0, signedIn ? data.puzzles.length : 5).map((puzzle, index) => {
          const progress = data.progress[String(puzzle.id)];
          return (
            <button key={puzzle.id} type="button" onClick={() => onSelect(puzzle.id)} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/60 p-4 text-left transition-colors hover:border-cyan-400/40">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-xs font-black text-cyan-300">{index + 1}</span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{puzzle.title}</span><span className="mt-1 block text-xs text-zinc-500">{puzzle.clueCount} clues</span></span>
              {progress?.completed ? <Check aria-label="Completed" className="shrink-0 text-emerald-400" strokeWidth={3} /> : progress ? <span className="shrink-0 text-xs font-black text-amber-300">● {progress.bestProgressPercent}%</span> : <Grid3X3 className="shrink-0 text-zinc-600" size={18} />}
            </button>
          );
        })}
        {!loading && !signedIn && data.puzzles.length > 5 && <>
          <div className="py-2 text-center">
            <button type="button" onClick={() => window.dispatchEvent(new Event("funfriday-request-google-login"))} className="rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-5 py-3 text-xs font-black uppercase tracking-widest text-cyan-200 transition-colors hover:bg-cyan-300/20">
              Log in to unlock {data.puzzles.length - 5} more Logic Grid puzzles
            </button>
          </div>
          {data.puzzles.slice(5).map((puzzle) => <div key={`locked-${puzzle.id}`} aria-hidden="true" className="h-20 rounded-2xl border border-white/10 bg-zinc-900/60 blur-[4px]" />)}
        </>}
        {!loading && !data.puzzles.length && <p className="rounded-2xl border border-white/10 p-6 text-sm text-zinc-500">No Logic Grid puzzles available yet.</p>}
      </div>
    </section>
  );
}
