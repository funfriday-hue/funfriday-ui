"use client";

import Cookies from "js-cookie";
import { ArrowRight, BookOpen, CircleHelp, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[.03] px-3 py-4">
      <p className="text-lg font-black text-cyan-300">{value}</p>
      <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-zinc-500">
        {label}
      </p>
    </div>
  );
}

export default function FlockTogetherLanding() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [guide, setGuide] = useState<"how" | "rules" | null>(null);
  useEffect(() => setName(Cookies.get("playerName") ?? ""), []);
  const launch = async () => {
    if (!name.trim() || (joining && !code.trim())) {
      setError("Enter your name and room code to continue.");
      return;
    }
    setLoading(true);
    try {
      const base =
        window.location.hostname === "localhost"
          ? "http://localhost:8080/api"
          : "/api";
      const id = code.trim().toUpperCase();
      const response = await fetch(
        joining ? `${base}/rooms/join/${id}` : `${base}/rooms/create`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(
            joining
              ? { playerName: name.trim() }
              : { type: "FLOCK_TOGETHER", host: name.trim() },
          ),
        },
      );
      if (!response.ok) throw new Error(await response.text());
      const room = await response.json();
      Cookies.set("playerName", name.trim(), { expires: 1, path: "/" });
      sessionStorage.setItem("funfriday-room-admission", room.roomId ?? id);
      router.push(`/room/${room.roomId ?? id}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to open room.",
      );
      setLoading(false);
    }
  };
  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_20%_10%,rgba(34,211,238,.17),transparent_26%),radial-gradient(circle_at_80%_30%,rgba(232,121,249,.16),transparent_30%),#08080d] px-5 pb-16 pt-28 text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.2fr_.8fr]">
        <section>
          <p className="text-[11px] font-black uppercase tracking-[.45em] text-fuchsia-300">
            FunFriday Board Games
          </p>
          <h1 className="mt-4 text-6xl font-black uppercase leading-[.86] tracking-tight sm:text-8xl">
            Think Like
            <br />
            <span className="bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300 bg-clip-text text-transparent">
              Flock.
            </span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-zinc-300">
            A live party game about predicting the answer your friends will
            choose. Match the flock, collect White Sheep, and avoid the Black
            Sheep.
          </p>
          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3 text-center">
            <Fact value="4–14" label="Players" />
            <Fact value="45 sec" label="To answer" />
            <Fact value="8 sheep" label="To win" />
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => setGuide("how")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[.04] px-4 py-3 text-[10px] font-black uppercase tracking-[.16em] text-cyan-200 transition hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-cyan-300/10"
            >
              <CircleHelp size={15} />
              How to play
            </button>
            <button
              onClick={() => setGuide("rules")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[.04] px-4 py-3 text-[10px] font-black uppercase tracking-[.16em] text-cyan-200 transition hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-cyan-300/10"
            >
              <BookOpen size={15} />
              Rule book
            </button>
          </div>
        </section>
        <section className="rounded-[2.5rem] border border-white/10 bg-black/60 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
          <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setJoining(false)}
              className={`rounded-lg py-2.5 text-xs font-black uppercase tracking-widest ${!joining ? "bg-white text-black" : "text-zinc-400"}`}
            >
              Create room
            </button>
            <button
              type="button"
              onClick={() => setJoining(true)}
              className={`rounded-lg py-2.5 text-xs font-black uppercase tracking-widest ${joining ? "bg-white text-black" : "text-zinc-400"}`}
            >
              Join room
            </button>
          </div>
          <div className="mt-7">
            <p className="text-[10px] font-black uppercase tracking-[.3em] text-cyan-300">
              {joining ? "Join your flock" : "Start a game"}
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase">
              {joining ? "Enter room code" : "Create Think Like Flock"}
            </h2>
          </div>
          <label className="mt-6 block text-[10px] font-black uppercase tracking-widest text-zinc-500">
            Your name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              placeholder="Your name"
              className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-base font-bold normal-case tracking-normal text-white placeholder:text-zinc-600 outline-none transition focus:border-cyan-300"
            />
          </label>
          {joining && (
            <label className="mt-4 block text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Room code
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                maxLength={12}
                placeholder="ABC123"
                className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 font-mono text-lg font-black tracking-[.3em] text-cyan-200 placeholder:text-zinc-600 outline-none transition focus:border-cyan-300"
              />
            </label>
          )}
          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
          <button
            type="button"
            disabled={loading}
            onClick={launch}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-5 py-4 text-xs font-black uppercase tracking-[.2em] text-black transition hover:scale-[1.02] disabled:opacity-50"
          >
            {loading ? "Connecting…" : joining ? "Join room" : "Create room"}
            <ArrowRight size={16} />
          </button>
          <p className="mt-5 text-center text-xs leading-5 text-zinc-500">
            Create a private room, share its code, then see whether your group
            thinks alike.
          </p>
        </section>
      </div>
      <section className="mx-auto mt-20 max-w-4xl border-t border-white/10 pt-10 text-center">
        <p className="text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">
          Play Think Like Flock online
        </p>
        <h2 className="mt-3 text-2xl font-black uppercase sm:text-3xl">
          A social guessing game for your next game night
        </h2>
        <p className="mx-auto mt-5 max-w-3xl text-sm leading-7 text-zinc-400 sm:text-base">
          Think Like Flock is a herd-mentality-style online party game for 4–14
          players. Everyone writes a private answer, then the host reveals them
          one at a time. Match the crowd to earn White Sheep, but avoid becoming
          the Black Sheep. The first player to collect eight White Sheep while
          free of the Black Sheep wins.
        </p>
      </section>
      <nav
        aria-label="Explore more FunFriday games"
        className="mx-auto mt-12 max-w-4xl border-t border-white/10 pt-8 text-center"
      >
        <p className="text-[10px] font-black uppercase tracking-[.22em] text-zinc-500">
          Explore more games
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link
            href="/telepathy"
            className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-black uppercase tracking-wide text-zinc-300 transition-colors hover:border-cyan-300 hover:text-cyan-200"
          >
            📡 Telepathy
          </Link>
          <Link
            href="/cricket-quiz"
            className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-black uppercase tracking-wide text-zinc-300 transition-colors hover:border-cyan-300 hover:text-cyan-200"
          >
            🏏 Cricket Quiz
          </Link>
          <Link
            href="/wordle-quiz"
            className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-black uppercase tracking-wide text-zinc-300 transition-colors hover:border-cyan-300 hover:text-cyan-200"
          >
            ⌨️ Wordle Rush
          </Link>
          <Link
            href="/sudoku-quiz"
            className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-black uppercase tracking-wide text-zinc-300 transition-colors hover:border-cyan-300 hover:text-cyan-200"
          >
            🔢 Sudoku
          </Link>
          <Link
            href="/crossword-quiz"
            className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-black uppercase tracking-wide text-zinc-300 transition-colors hover:border-cyan-300 hover:text-cyan-200"
          >
            ✏️ Crossword
          </Link>
        </div>
      </nav>
      <GuideModal kind={guide} onClose={() => setGuide(null)} />
    </main>
  );
}

function GuideModal({
  kind,
  onClose,
}: {
  kind: "how" | "rules" | null;
  onClose: () => void;
}) {
  const isRules = kind === "rules";
  return (
    <AnimatePresence>
      {kind && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onClose}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
        >
          <motion.section
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: "spring", damping: 24 }}
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={
              isRules
                ? "Think Like Flock rule book"
                : "How to play Think Like Flock"
            }
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/15 bg-[#101015] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">
                  Think Like Flock
                </p>
                <h2 className="mt-2 text-3xl font-black uppercase">
                  {isRules ? "Rule book" : "How to play"}
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="rounded-full border border-white/15 p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            {isRules ? (
              <div className="mt-7 space-y-5 text-sm leading-6 text-zinc-300">
                <Rule title="Set up">
                  Create or join a private room. Four to fourteen players answer
                  every question, including the host.
                </Rule>
                <Rule title="Answer phase — 45 seconds">
                  Everyone writes one private answer of up to 50 characters.
                  When every player has answered, or time runs out, the host
                  starts the reveal.
                </Rule>
                <Rule title="Winning White Sheep">
                  A single most-common answer earns one White Sheep for everyone
                  who gave it. If two or more answers tie for most common,
                  nobody earns White Sheep that round.
                </Rule>
                <Rule title="Black Sheep">
                  Only one unmatched answer creates a Black Sheep. If two or
                  more answers are unmatched, no Black Sheep is assigned. Black
                  Sheep stays with its holder until the host passes or removes
                  it; a holder can still receive White Sheep but cannot win
                  while holding Black Sheep.
                </Rule>
                <Rule title="Winning and tiebreak">
                  Reach eight White Sheep without holding Black Sheep to win. If
                  multiple eligible players reach the leading score together,
                  play additional rounds until one eligible player leads.
                </Rule>
                <Rule title="Host review">
                  The host reveals answers in any order, then drags White Sheep
                  or Black Sheep to players. The host has a shared ten-minute
                  reveal and review window.
                </Rule>
              </div>
            ) : (
              <ol className="mt-7 space-y-4 text-sm leading-6 text-zinc-300">
                <li>
                  <b className="text-white">1. Write privately.</b> Read the
                  question and submit one answer before the 45-second timer
                  ends.
                </li>
                <li>
                  <b className="text-white">2. Reveal the flock.</b> The host
                  selects player circles to reveal answers one at a time.
                </li>
                <li>
                  <b className="text-white">3. Match the crowd.</b> The single
                  largest matching group earns White Sheep. A sole odd answer
                  can receive Black Sheep.
                </li>
                <li>
                  <b className="text-white">4. Reach eight.</b> Collect eight
                  White Sheep while not holding Black Sheep. If the lead is
                  tied, keep playing until one player is ahead.
                </li>
              </ol>
            )}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
function Rule({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="font-black uppercase text-cyan-100">{title}</h3>
      <p className="mt-1 text-zinc-300">{children}</p>
    </section>
  );
}
