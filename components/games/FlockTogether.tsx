"use client";
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element, react-hooks/set-state-in-effect, react-hooks/purity */

import { Mic, MicOff, Play, Send, X } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import ResultModal from "../ResultModal";

const EMPTY_PLAYERS: any[] = [];
type Group = "white" | "black" | "none";
const clock = (value: number) => `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
function Sheep({ black = false, size = "size-6" }: { black?: boolean; size?: string }) { return <img src={black ? "/black-sheep.svg" : "/white-sheep.svg"} alt="" aria-hidden="true" className={`${size} shrink-0 drop-shadow-[0_0_8px_rgba(255,255,255,.4)]`} />; }

export default function FlockTogether({ roomId, playerId, stompClient, publicState, privateState }: any) {
  const meta = publicState?.gameSpecificPublicData ?? {};
  const phase = String(meta.phase ?? "ANSWER");
  const players = publicState?.players ?? EMPTY_PLAYERS;
  const isHost = publicState?.host?.id === playerId;
  const [now, setNow] = useState(Date.now());
  const [answer, setAnswer] = useState("");
  const [groups, setGroups] = useState<Record<string, Group>>({});
  const [reviewBlackId, setReviewBlackId] = useState<string | null>(null);
  const [draggingAward, setDraggingAward] = useState<Group | null>(null);
  const [micMutedOverride, setMicMutedOverride] = useState<boolean | null>(null);
  const privateGame = privateState?.privateGameData ?? {};
  const submitted = new Set(meta.submittedPlayerIds ?? []);
  const revealed = new Set(meta.revealedPlayerIds ?? []);
  const seconds = Math.max(0, Math.ceil((Number(meta.phaseEndsAtMillis ?? 0) - now) / 1000));
  const blackId = phase === "HOST_REVIEW" ? reviewBlackId : meta.blackSheepHolderId;
  const localPlayer = players.find((player: any) => player.id === playerId);
  const micMuted = micMutedOverride ?? (localPlayer?.micMuted !== false);
  const micMutedFor = (player: any) => player.id === playerId && micMutedOverride !== null ? micMutedOverride : player.micMuted !== false;
  const ranked = useMemo(() => [...players].sort((a, b) => (a.id === blackId ? 1 : b.id === blackId ? -1 : Number(b.score ?? 0) - Number(a.score ?? 0))), [players, blackId]);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(timer); }, []);
  useEffect(() => { setAnswer(""); }, [meta.roundNumber]);
  useEffect(() => { if (phase === "HOST_REVIEW") { const next: Record<string, Group> = {}; players.forEach((player: any) => { next[player.id] = (meta.whiteSheepPlayerIds ?? []).includes(player.id) ? "white" : "none"; }); setGroups(next); setReviewBlackId(meta.blackSheepHolderId ?? null); } }, [phase, meta.roundNumber, players, meta.blackSheepHolderId, meta.whiteSheepPlayerIds]);
  const publish = (type: string, payload: Record<string, unknown> = {}) => stompClient?.publish({ destination: `/app/game/${roomId}/move`, body: JSON.stringify({ type, playerId, ...payload }) });
  const assignSheep = (id: string, destination: Group) => { if (destination === "black") { if (reviewBlackId === id) return; setReviewBlackId(id); publish("FLOCK_SET_OUTCOME", { targetPlayerId: id, blackSheepHolderId: id }); return; } const previous = groups[id] ?? "none"; if (previous === destination) return; setGroups(current => ({ ...current, [id]: destination })); publish("FLOCK_SET_OUTCOME", { targetPlayerId: id, earnsWhiteSheep: destination === "white" }); };
  const clearBlackSheep = () => { setReviewBlackId(null); publish("FLOCK_SET_OUTCOME", { clearBlackSheep: true }); };
  const toggleMic = () => {
    const muted = !micMuted;
    setMicMutedOverride(muted);
    stompClient?.publish({ destination: `/app/game/${roomId}/mic`, body: JSON.stringify({ muted }) });
  };
  if (phase === "COMPLETE") return <Results players={ranked} blackId={meta.blackSheepHolderId} roundResults={meta.roundResults ?? []} roomId={roomId} playerId={playerId} isHost={isHost} stompClient={stompClient} />;
  return <main className="min-h-full bg-[radial-gradient(circle_at_top,_rgba(34,211,238,.13),transparent_38%),#08080d] pb-12 text-white"><div className="mx-auto max-w-[1800px] px-4 pt-[132px] sm:px-7">
    <header className="sticky top-[132px] z-30 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/95 px-5 py-3 shadow-2xl backdrop-blur"><p className="text-[10px] font-black uppercase tracking-[.34em] text-fuchsia-300">Think Like Flock · Round {meta.roundNumber ?? 1} <span className="text-cyan-200">· {meta.category}</span></p><div className="min-w-24 text-right"><p className="font-mono text-2xl font-black text-cyan-300">{clock(seconds)}</p><p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{phase === "ANSWER" ? "answer time" : "host resolution"}</p></div></header>
    <div className="mt-5 grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_19rem]"><section className="min-w-0 rounded-[2rem] border border-white/10 bg-zinc-950/80 p-4 sm:p-6"><PlayerCircle players={players} currentPlayerId={playerId} submitted={submitted} revealed={revealed} answers={meta.revealedAnswers ?? {}} blackId={blackId} phase={phase} prompt={meta.prompt} isHost={isHost} groups={groups} draggingAward={draggingAward} setDraggingAward={setDraggingAward} onAssign={assignSheep} onClearBlack={clearBlackSheep} onFinalize={() => publish("FLOCK_FINALIZE_ROUND")} onReveal={(targetPlayerId: string) => publish("FLOCK_REVEAL_PLAYER", { targetPlayerId })} onNextRound={() => publish("FLOCK_START_NEXT_ROUND")}/>
      {phase === "ANSWER" && <div className="mx-auto mt-6 max-w-3xl">{!privateGame.submitted ? <form onSubmit={event => { event.preventDefault(); if (answer.trim()) publish("FLOCK_SUBMIT_ANSWER", { answer: answer.trim() }); }} className="flex flex-col gap-2 sm:flex-row"><input autoFocus maxLength={50} value={answer} onChange={event => setAnswer(event.target.value)} placeholder="Your private answer" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-5 py-4 text-lg font-semibold outline-none focus:border-cyan-300"/><button className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-7 py-4 text-xs font-black uppercase tracking-widest text-black"><Send size={16}/>Submit</button></form> : <p className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-5 py-4 text-center font-bold text-emerald-100">Answer locked. Waiting for the flock…</p>}</div>}
      </section><aside className="2xl:sticky 2xl:top-[calc(132px+1.25rem)] rounded-[2rem] border border-white/10 bg-black/65 p-5"><p className="text-[10px] font-black uppercase tracking-[.34em] text-zinc-500">Live flock</p><div className="mt-4 space-y-2">{ranked.map(player => <ScoreRow key={player.id} player={player} black={player.id === blackId} currentPlayerId={playerId} micMuted={micMutedFor(player)} onToggleMic={toggleMic}/>)}</div></aside></div></div></main>;
}

function PlayerCircle({ players, currentPlayerId, submitted, revealed, answers, blackId, phase, prompt, isHost, groups, draggingAward, setDraggingAward, onAssign, onClearBlack, onReveal, onNextRound, onFinalize }: any) {
  const horizontalRadius = players.length < 6 ? 250 : 275;
  const verticalRadius = players.length < 6 ? 190 : 210;
  const positionFor = (index: number) => {
    const angle = index / Math.max(players.length, 1) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * horizontalRadius, y: Math.sin(angle) * verticalRadius };
  };
  const action = phase === "ROUND_COMPLETE"
    ? (isHost ? <button onClick={onNextRound} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-5 py-3 text-[10px] font-black uppercase tracking-[.16em] text-black"><Play size={15}/>Start next round</button> : <p className="text-xs font-bold text-zinc-400">Waiting for host</p>)
    : phase === "HOST_REVEAL"
      ? <p className="text-xs font-bold text-zinc-400">{isHost ? "Choose a player to reveal" : "Host is revealing answers"}</p>
      : phase === "HOST_REVIEW"
        ? (isHost ? <><p className="text-[10px] font-black uppercase tracking-[.14em] text-amber-100">Drag a sheep to a player</p><div className="flex gap-2"><button draggable onDragStart={() => setDraggingAward("white")} onDragEnd={() => setDraggingAward(null)} className="flex cursor-grab items-center gap-1 rounded-lg border border-cyan-300/60 bg-cyan-300/10 px-2 py-2 text-[10px] font-black uppercase text-cyan-100"><Sheep size="size-5"/>White</button>{!blackId && <button draggable onDragStart={() => setDraggingAward("black")} onDragEnd={() => setDraggingAward(null)} className="flex cursor-grab items-center gap-1 rounded-lg border border-amber-300/60 bg-amber-300/10 px-2 py-2 text-[10px] font-black uppercase text-amber-100"><Sheep black size="size-5"/>Black</button>}</div><button onClick={onFinalize} className="rounded-lg bg-white px-4 py-2 text-[10px] font-black uppercase tracking-widest text-black">Lock round</button></> : <p className="text-xs font-bold text-zinc-400">Host is assigning sheep</p>)
        : null;
  return <div className="relative mx-auto min-h-[560px] max-w-5xl overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-[radial-gradient(circle,rgba(34,211,238,.12),transparent_54%)] sm:min-h-[680px]">
    <div className="absolute left-1/2 top-1/2 z-20 flex size-52 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-3 rounded-full border border-cyan-300/30 bg-black/75 px-5 text-center shadow-[0_0_50px_rgba(34,211,238,.10)] sm:size-64"><p className="text-sm font-black leading-snug text-cyan-50 sm:text-base">{prompt}</p>{action}</div>
    {players.map((player: any, index: number) => {
      const { x, y } = positionFor(index);
      const isRevealed = revealed.has(player.id);
      const isBlack = player.id === blackId;
      const showCurrentPlayerToken = phase === "ANSWER" && player.id === currentPlayerId;
      const canReveal = phase === "HOST_REVEAL" && isHost && !isRevealed;
      const canAssign = phase === "HOST_REVIEW" && isHost;
      return <motion.div key={`${player.id}-${isRevealed}`} initial={isRevealed ? { opacity: 1, x, y, scale: 1, rotateY: 180 } : { opacity: 0, x, y, scale: .75 }} animate={{ opacity: 1, x, y, scale: 1, rotateY: 0 }} transition={isRevealed ? { duration: .55, ease: "easeInOut" } : { type: "spring", stiffness: 120, damping: 17 }} style={{ transformStyle: "preserve-3d" }} className="absolute left-1/2 top-1/2 w-40 -translate-x-1/2 -translate-y-1/2 text-center">
        <div onDragOver={event => canAssign && event.preventDefault()} onDrop={() => draggingAward && canAssign && onAssign(player.id, draggingAward)} className={`relative rounded-2xl p-1 transition ${canAssign && draggingAward ? "ring-2 ring-fuchsia-300/70" : ""}`}>
          <button disabled={!canReveal} onClick={() => canReveal && onReveal(player.id)} className={`mx-auto flex size-14 items-center justify-center rounded-full border transition ${canReveal ? "cursor-pointer border-fuchsia-300 bg-fuchsia-300/15 hover:scale-110" : showCurrentPlayerToken ? "border-cyan-200 bg-cyan-300/25 shadow-[0_0_20px_rgba(34,211,238,.45)]" : isBlack ? "border-amber-200 bg-amber-300/10 shadow-[0_0_20px_rgba(251,191,36,.55)]" : isRevealed ? "border-cyan-300 bg-cyan-300/15" : submitted.has(player.id) ? "border-emerald-300 bg-emerald-300/10" : "border-white/15 bg-black"}`}>{isBlack ? <Sheep black size="size-10"/> : <span className="text-lg font-black">{player.name.slice(0, 1)}</span>}</button>
          {canAssign && isBlack && <button onClick={onClearBlack} className="absolute left-1/2 top-0 grid size-5 translate-x-5 -translate-y-1 place-items-center rounded-full border border-amber-100/70 bg-black text-amber-100 shadow-lg" title="Remove Black Sheep"><X size={12}/></button>}
        </div>
        <p className="mt-2 truncate text-sm font-black">{player.name}</p>
        {canReveal ? <button onClick={() => onReveal(player.id)} className="mt-1 text-[10px] font-black uppercase tracking-widest text-fuchsia-200">Reveal</button> : <p title={isRevealed ? String(answers[player.id] ?? "No answer") : undefined} className="mx-auto mt-1 max-w-36 truncate whitespace-nowrap text-xs font-bold text-zinc-400">{isRevealed ? `“${answers[player.id] ?? "No answer"}”` : submitted.has(player.id) ? "Answered" : "Thinking…"}</p>}
      </motion.div>;
    })}
    {phase === "HOST_REVIEW" && players.map((player: any, index: number) => {
      if (groups[player.id] !== "white") return null;
      const { x, y } = positionFor(index);
      // Keep the award adjacent to the avatar instead of somewhere on the
      // radius. This prevents it from colliding with the name/answer text.
      const topOrBottomPlayer = Math.abs(y) > Math.abs(x);
      const awardX = topOrBottomPlayer ? x + 52 : x + (x < 0 ? 52 : -52);
      const awardY = y;
      return <div key={`${player.id}-white-award`} className="absolute left-1/2 top-1/2 z-30" style={{ transform: `translate(-50%, -50%) translate(${awardX}px, ${awardY}px)` }}>
        <span aria-label="White Sheep awarded" className="flex size-8 items-center justify-center rounded-full border border-cyan-200/60 bg-cyan-300/10 shadow-lg"><Sheep size="size-4"/></span>
        {isHost && <button onClick={() => onAssign(player.id, "none")} className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full border border-cyan-100/70 bg-black text-cyan-100 shadow-lg" title="Remove White Sheep"><X size={10}/></button>}
      </div>;
    })}
  </div>;
}
function ScoreRow({ player, black, currentPlayerId, micMuted, onToggleMic }: any) { const score = Math.min(8, Number(player.score ?? 0)); const mine = player.id === currentPlayerId; return <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${mine ? "border-cyan-300/70 bg-cyan-300/10 shadow-[0_0_16px_rgba(34,211,238,.12)]" : black ? "border-amber-200/50 bg-amber-300/10" : "border-white/10 bg-white/[.03]"}`}><span className="truncate text-sm font-black">{player.name}{mine && <span className="ml-1 text-[9px] font-bold lowercase text-cyan-200/80">(you)</span>}</span><div className="flex shrink-0 items-center gap-2">{mine ? <button type="button" onClick={() => onToggleMic(player)} title={micMuted ? "Microphone muted" : "Microphone live"} aria-label={micMuted ? "Unmute your microphone" : "Mute your microphone"} className={`inline-flex size-7 items-center justify-center rounded-lg border transition ${micMuted ? "border-white/15 text-zinc-400" : "border-emerald-300/50 bg-emerald-300/10 text-emerald-100"}`}>{micMuted ? <MicOff size={14}/> : <Mic size={14}/>}</button> : <span title={micMuted ? "Microphone muted" : "Microphone live"} aria-label={micMuted ? "Microphone muted" : "Microphone live"} className={`inline-flex size-7 items-center justify-center rounded-lg border ${micMuted ? "border-white/10 text-zinc-500" : "border-emerald-300/35 bg-emerald-300/10 text-emerald-100"}`}>{micMuted ? <MicOff size={14}/> : <Mic size={14}/>}</span>}{black ? <span className="inline-flex items-center gap-1 text-xs font-black text-amber-100"><Sheep black size="size-7"/> ({score})</span> : <span className="flex max-w-28 flex-wrap justify-end gap-0.5">{Array.from({ length: score }).map((_, index) => <Sheep key={index} size="size-5"/>)}</span>}</div></div>; }
function Results({ players, blackId, roundResults, roomId, playerId, isHost, stompClient }: any) {
  const winner = players.find((player: any) => player.id !== blackId && Number(player.score ?? 0) >= 8);
  const names = new Map<string, string>(players.map((player: any) => [String(player.id), String(player.name)]));
  const localPlayerName = players.find((player: any) => player.id === playerId)?.name ?? "Player";
  return <ResultModal isOpen title={winner ? `${winner.name} wins` : "Think Like Flock complete"} players={players} localPlayerName={localPlayerName} localPlayerId={playerId} renderStats={(player: any) => player.id === blackId ? <span className="inline-flex items-center gap-1 text-xs font-black text-amber-100"><Sheep black size="size-7"/> ({player.score ?? 0})</span> : <span className="flex max-w-36 flex-wrap justify-end gap-0.5">{Array.from({ length: Number(player.score ?? 0) }).map((_, index) => <Sheep key={index} size="size-5"/>)}</span>} onRestart={isHost ? () => stompClient?.publish({ destination: `/app/game/${roomId}/lobby`, body: "{}" }) : undefined} restartLabel="Restart" returnHref="/flock-together" returnLabel="Return to Think Like Flock" sidePanel={<div><div className="mb-3 flex items-center justify-between gap-3"><p className="text-[10px] font-mono font-bold uppercase tracking-[.22em] text-zinc-500">All questions</p><p className="text-[10px] font-bold text-zinc-500">Round recap</p></div><div className="space-y-2">{roundResults.map((round: any) => <article key={round.roundNumber} className="rounded-xl border border-white/10 bg-black/20 px-4 py-3"><p className="text-[10px] font-black uppercase tracking-wider text-cyan-300">Round {round.roundNumber}{round.category ? ` · ${round.category}` : ""}</p><p className="mt-1 text-sm font-bold text-white">“{round.prompt}”</p><div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(round.answers ?? {}).map(([id, answer]) => <span key={id} className="rounded-md bg-white/[.06] px-2 py-1 text-[10px] font-bold text-zinc-300">{names.get(String(id)) ?? "Player"}: {String(answer)}</span>)}</div></article>)}{!roundResults.length && <p className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-500">No completed rounds yet.</p>}</div></div>}/>;
}
