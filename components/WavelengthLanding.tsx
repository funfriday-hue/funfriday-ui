"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, CircleHelp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Cookies from "js-cookie";
import React, { useEffect, useState } from "react";

export default function WavelengthLanding() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [guide, setGuide] = useState<"how" | "rules" | null>(null);
  useEffect(() => {
    const syncName = () => setName(Cookies.get("playerName") ?? "");
    syncName();
    window.addEventListener("funfriday-auth-updated", syncName);
    return () => window.removeEventListener("funfriday-auth-updated", syncName);
  }, []);
  const launch = async () => {
    if (!name.trim() || (mode === "join" && !code.trim())) {
      setError("Enter your name and room code to continue.");
      return;
    }
    setLoading(true);
    setError("");
    const base =
      window.location.hostname === "localhost"
        ? "http://localhost:8080/api"
        : "/api";
    try {
      const response = await fetch(
        mode === "create"
          ? `${base}/rooms/create`
          : `${base}/rooms/join/${code.trim().toUpperCase()}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(
            mode === "create"
              ? { type: "WAVELENGTH", host: name.trim() }
              : { playerName: name.trim() },
          ),
        },
      );
      if (!response.ok)
        throw new Error((await response.text()) || "Unable to open room.");
      const room = await response.json();
      const roomId = room.roomId || code.trim().toUpperCase();
      Cookies.set("playerName", name.trim(), { expires: 1, path: "/" });
      sessionStorage.setItem("funfriday-room-admission", roomId);
      router.push(`/room/${roomId}`);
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
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[11px] font-black uppercase tracking-[.45em] text-fuchsia-300"
          >
            FunFriday Board Games
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="mt-4 text-6xl font-black uppercase leading-[.86] tracking-tight sm:text-8xl"
          >
            Find the
            <br />
            <span className="bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300 bg-clip-text text-transparent">
              Telepathy.
            </span>
          </motion.h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-zinc-300">
            A team-versus-team social guessing game. One clue guides the dial;
            the closer your team gets to the hidden target, the more points you
            score.
          </p>
          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3 text-center">
            <Fact value="4–14" label="Players" />
            <Fact value="2 teams" label="Balanced" />
            <Fact value="10 pts" label="To win" />
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <GuideButton
              onClick={() => setGuide("how")}
              icon={<CircleHelp size={15} />}
              label="How to play"
            />
            <GuideButton
              onClick={() => setGuide("rules")}
              icon={<BookOpen size={15} />}
              label="Rule book"
            />
          </div>
        </section>
        <motion.section
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
          className="rounded-[2.5rem] border border-white/10 bg-black/60 p-7 shadow-2xl backdrop-blur-xl sm:p-9"
        >
          <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setMode("create")}
              className={`rounded-lg py-2.5 text-xs font-black uppercase tracking-widest ${mode === "create" ? "bg-white text-black" : "text-zinc-400"}`}
            >
              Create room
            </button>
            <button
              type="button"
              onClick={() => setMode("join")}
              className={`rounded-lg py-2.5 text-xs font-black uppercase tracking-widest ${mode === "join" ? "bg-white text-black" : "text-zinc-400"}`}
            >
              Join room
            </button>
          </div>
          <div className="mt-7">
            <p className="text-[10px] font-black uppercase tracking-[.3em] text-cyan-300">
              {mode === "create" ? "Start a game" : "Join your team"}
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase">
              {mode === "create" ? "Create Telepathy" : "Enter room code"}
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
          {mode === "join" && (
            <label className="mt-4 block text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Room code
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                maxLength={6}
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
            {loading
              ? "Connecting…"
              : mode === "create"
                ? "Create room"
                : "Join room"}
            <ArrowRight size={16} />
          </button>
          <p className="mt-5 text-center text-xs leading-5 text-zinc-500">
            Each team needs at least two players. You will choose your team in
            the lobby.
          </p>
        </motion.section>
      </div>
      <section className="mx-auto mt-20 max-w-4xl border-t border-white/10 pt-10 text-center">
        <p className="text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">
          Play Telepathy online
        </p>
        <h2 className="mt-3 text-2xl font-black uppercase sm:text-3xl">
          A team guessing game for your next game night
        </h2>
        <div className="mt-5 space-y-3 text-sm leading-7 text-zinc-400 sm:text-base">
          <p>
            Telepathy is an online social board game for 4–14 players. Create a
            private room, share the room code, then divide into two balanced
            teams.
          </p>
          <p>
            Each round, a clue giver guides the other team toward a hidden point
            between two ideas. Discuss the clue, set the shared dial, and score
            more points by landing closer to the target.
          </p>
          <p>
            Use the Rule Book above for the full scoring and timer rules, then
            invite friends and start playing Telepathy online.
          </p>
        </div>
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
          <Link
            href="/logic-grid-quiz"
            className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-black uppercase tracking-wide text-zinc-300 transition-colors hover:border-cyan-300 hover:text-cyan-200"
          >
            🧩 Logic Grid
          </Link>
        </div>
      </nav>
      <GuideModal kind={guide} onClose={() => setGuide(null)} />
    </main>
  );
}
function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4">
      <p className="text-xl font-black text-cyan-200">{value}</p>
      <p className="mt-1 text-[9px] font-black uppercase tracking-widest text-zinc-500">
        {label}
      </p>
    </div>
  );
}
function GuideButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[.04] px-4 py-3 text-[10px] font-black uppercase tracking-[.16em] text-cyan-200 transition hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-cyan-300/10"
    >
      {icon}
      {label}
    </button>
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
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
          onMouseDown={onClose}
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
              isRules ? "Telepathy rule book" : "How to play Telepathy"
            }
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/15 bg-[#101015] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">
                  Telepathy
                </p>
                <h2 className="mt-2 text-3xl font-black uppercase">
                  {isRules ? "Rule book" : "How to play"}
                </h2>
              </div>
              <button
                type="button"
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
                  Create or join a room. Four to fourteen players join one of
                  two teams. Every team must have at least two players, and the
                  teams must stay balanced.
                </Rule>
                <Rule title="Clue phase — 30 seconds">
                  The active team selects a clue giver. Only the clue giver sees
                  the hidden target on the spectrum, then submits one clue of
                  1–50 characters.
                </Rule>
                <Rule title="Guess phase — 75 seconds">
                  The clue giver's teammates discuss the clue and move one
                  shared dial from the left endpoint to the right endpoint. Any
                  teammate except the clue giver can move it; lock it in before
                  time expires.
                </Rule>
                <Rule title="Points">
                  Landing in the centre scores 4 points; the adjacent bands
                  score 3, then 2 points. A miss scores 0. The target is
                  revealed after every guess.
                </Rule>
                <Rule title="Winning">
                  Teams alternate clue turns. The first team to 10 points wins.
                  If neither team gets there, the game ends after 10 rounds and
                  the higher score wins.
                </Rule>
              </div>
            ) : (
              <ol className="mt-7 space-y-4 text-sm leading-6 text-zinc-300">
                <li>
                  <b className="text-white">1. Join a team.</b> Pick a side in
                  the lobby. Teams need at least two people and must be
                  balanced.
                </li>
                <li>
                  <b className="text-white">2. Give one clue.</b> Your team’s
                  clue giver sees a target hidden between two extremes and
                  writes a short hint.
                </li>
                <li>
                  <b className="text-white">3. Read the room.</b> The other team
                  talks it through, moves the dial, and locks their answer.
                </li>
                <li>
                  <b className="text-white">4. Watch the reveal.</b> The closer
                  the dial lands, the more points your team earns. Reach 10
                  first to win.
                </li>
              </ol>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-8 w-full rounded-xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-4 py-3 text-xs font-black uppercase tracking-[.16em] text-black"
            >
              Got it
            </button>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
function Rule({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="font-black uppercase tracking-wide text-fuchsia-200">
        {title}
      </h3>
      <p className="mt-1">{children}</p>
    </section>
  );
}
