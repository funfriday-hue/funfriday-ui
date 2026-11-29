"use client";

import { AnimatePresence, motion } from "framer-motion";
import { LockKeyhole, Mic, MicOff, Send } from "lucide-react";
import { useEffect, useState, type PointerEvent } from "react";
import AdSlot from "../AdSlot";
import ResultModal from "../ResultModal";
import { ADSENSE_SLOTS } from "@/lib/adsense";

const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function Wavelength({
  roomId,
  playerId,
  stompClient,
  publicState,
  privateState,
}: {
  roomId: string;
  playerId: string;
  stompClient: any;
  publicState: any;
  privateState: any;
}) {
  const meta = publicState?.gameSpecificPublicData || {};
  const privateGame = privateState?.privateGameData || {};
  const [now, setNow] = useState(Date.now());
  const [hint, setHint] = useState("");
  const [dial, setDial] = useState(0);
  const [micMutedOverride, setMicMutedOverride] = useState<boolean | null>(
    null,
  );
  const phase = String(meta.phase || "CLUE");
  const teamId = privateGame.teamId;
  const isClueGiver = Boolean(privateGame.isClueGiver);
  const activeTeam = String(meta.activeTeamId || "A");
  const guessingTeam = String(meta.guessingTeamId || "B");
  const canGuess = phase === "GUESS" && teamId === guessingTeam && !isClueGiver;
  const phaseSeconds = Math.max(
    0,
    Math.ceil((Number(meta.phaseEndsAtMillis || 0) - now) / 1000),
  );
  const teamNames = meta.teamNames || {};
  const teamScores = meta.teamScores || {};
  const clueGiverName =
    publicState?.players?.find((player: any) => player.id === meta.clueGiverId)
      ?.name ||
    teamNames[activeTeam] ||
    "The clue giver";
  const target = privateGame.target ?? meta.target;
  const cardOptions = Array.isArray(privateGame.cardOptions)
    ? privateGame.cardOptions
    : [];
  const spectrumLabels = {
    leftLabel: String(meta.leftLabel || "Left"),
    rightLabel: String(meta.rightLabel || "Right"),
  };
  const dialValue = canGuess ? dial : Number(meta.dialPosition || 0);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    setDial(Number(meta.dialPosition || 0));
  }, [meta.dialPosition, meta.roundNumber]);
  useEffect(() => {
    setHint("");
  }, [meta.roundNumber]);
  const publish = (type: string, payload: object = {}) =>
    stompClient?.publish({
      destination: `/app/game/${roomId}/move`,
      body: JSON.stringify({ type, playerId, ...payload }),
    });
  const setDialAndSync = (value: number) => {
    const next = Math.round(Math.max(-100, Math.min(100, value)));
    setDial(next);
    publish("WAVELENGTH_SET_DIAL", { dialPosition: next });
  };
  const micMutedFor = (member: any) =>
    member.id === playerId && micMutedOverride !== null
      ? micMutedOverride
      : member.micMuted !== false;
  const setMicMuted = (muted: boolean) => {
    setMicMutedOverride(muted);
    stompClient?.publish({
      destination: `/app/game/${roomId}/mic`,
      body: JSON.stringify({ muted }),
    });
  };
  const remainingProgress =
    phase === "SELECT_CARD"
      ? phaseSeconds / 20
      : phase === "CLUE"
      ? phaseSeconds / 30
      : phase === "GUESS"
        ? phaseSeconds / 75
        : phase === "REVEAL"
          ? phaseSeconds / 300
          : phase === "BREAK"
            ? phaseSeconds / 300
            : 0;
  const phaseLabel =
    phase === "SELECT_CARD"
      ? "Choose spectrum"
      : phase === "CLUE"
      ? "Clue phase"
      : phase === "GUESS"
        ? "Dial phase"
        : phase === "REVEAL"
          ? "Score reveal"
          : phase === "BREAK"
            ? "Round break"
            : "Final result";
  const turnAnnouncement =
    phase === "SELECT_CARD"
      ? `${clueGiverName} chooses a spectrum`
      : phase === "CLUE"
      ? `${clueGiverName} gives the hint`
      : phase === "GUESS"
        ? `${teamNames[guessingTeam] || "Active team"} guesses the clue`
        : phase === "BREAK"
          ? "Round complete"
          : "The connection";
  const finalTeams = ["A", "B"]
    .map((id) => ({
      id,
      name: teamNames[id] || `Team ${id}`,
      score: Number(teamScores[id] || 0),
      playerNames: (publicState?.players || [])
        .filter((player: any) => meta.teamAssignments?.[player.id] === id)
        .map((player: any) => player.name),
    }))
    .sort((a, b) => b.score - a.score);
  const resultTitle =
    finalTeams[0]?.score === finalTeams[1]?.score
      ? "It’s a draw"
      : `${finalTeams[0]?.name || "Team"} wins`;
  const roundResults = Array.isArray(meta.roundResults)
    ? meta.roundResults
    : [];
  const isHost = publicState?.host?.id === playerId;
  const hostName =
    publicState?.host?.name ||
    publicState?.players?.find(
      (player: any) => player.id === publicState?.host?.id,
    )?.name ||
    "The host";
  const localPlayerName =
    publicState?.players?.find((player: any) => player.id === playerId)?.name ||
    "You";

  return (
    <>
      <main className="min-h-full w-full overflow-y-auto bg-[radial-gradient(circle_at_top,_rgba(34,211,238,.14),transparent_35%),#08080d] pb-10 text-white">
        <div className="grid min-h-full xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:pt-8">
            <p className="mb-2 text-center text-base font-black uppercase tracking-[.24em] text-cyan-300 sm:text-xl">
              {turnAnnouncement}
            </p>
            <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-950/80 p-3 shadow-2xl sm:p-4">
              <div className="flex items-center justify-between gap-5">
                <div>
                  <h2 className="text-lg font-black uppercase sm:text-xl">
                    {phase === "SELECT_CARD" ? (
                      "Choosing a spectrum"
                    ) : (
                      <>
                        {meta.leftLabel}{" "}
                        <span className="mx-2 text-zinc-600">↔</span>{" "}
                        {meta.rightLabel}
                      </>
                    )}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="font-mono text-3xl font-black text-cyan-300">
                    {formatSeconds(phaseSeconds)}
                  </p>
                  <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
                    server timer
                  </p>
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  animate={{
                    width: `${Math.max(0, remainingProgress * 100)}%`,
                  }}
                  transition={{ ease: "linear", duration: 0.2 }}
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-amber-300 to-cyan-300"
                />
              </div>

              <AnimatePresence mode="wait">
                {phase === "SELECT_CARD" && (
                  <motion.section
                    key="select-card"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    className="mx-auto mt-5 max-w-3xl"
                  >
                    {isClueGiver ? (
                      <>
                        <p className="text-center text-xs font-black uppercase tracking-[.24em] text-amber-200">
                          Choose one spectrum
                        </p>
                        <p className="mt-2 text-center text-sm text-zinc-400">
                          Only you can see these choices. Pick before the timer ends.
                        </p>
                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                          {cardOptions.map((card: any, index: number) => (
                            <button
                              key={`${card.leftLabel}-${card.rightLabel}-${index}`}
                              type="button"
                              onClick={() =>
                                publish("WAVELENGTH_SELECT_CARD", {
                                  cardOptionIndex: index,
                                })
                              }
                              className="min-h-36 rounded-2xl border border-amber-300/30 bg-amber-300/[.06] p-4 text-left transition hover:-translate-y-0.5 hover:border-cyan-300 hover:bg-cyan-300/[.09] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                            >
                              <p className="text-[10px] font-black uppercase tracking-[.2em] text-amber-200">
                                {card.category}
                              </p>
                              <p className="mt-5 text-sm font-black text-white">
                                {card.leftLabel}
                              </p>
                              <p className="my-1 text-xs text-zinc-500">↔</p>
                              <p className="text-sm font-black text-white">
                                {card.rightLabel}
                              </p>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <Waiting message="The clue giver is choosing a spectrum…" />
                    )}
                  </motion.section>
                )}
                {phase === "CLUE" && (
                  <motion.section
                    key="clue"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    className="mt-3"
                  >
                    {isClueGiver ? (
                      <div className="mx-auto max-w-2xl">
                        <div className="rounded-2xl border border-amber-300/35 bg-amber-300/10 p-3 text-center">
                          <p className="text-[10px] font-black uppercase tracking-[.3em] text-amber-200">
                            Your secret target
                          </p>
                          <TelepathyWheel
                            target={Number(target)}
                            revealTarget
                            {...spectrumLabels}
                          />
                          <p className="mt-1 text-xs text-amber-100/75">
                            The coloured scoring zones are visible only to you.
                          </p>
                        </div>
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            if (hint.trim())
                              publish("WAVELENGTH_SUBMIT_HINT", {
                                hint: hint.trim(),
                              });
                          }}
                          className="mt-3 flex gap-2"
                        >
                          <input
                            maxLength={50}
                            value={hint}
                            onChange={(event) => setHint(event.target.value)}
                            placeholder="Enter a hint (50 characters max)"
                            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-4 py-2.5 font-semibold outline-none transition focus:border-cyan-300"
                          />
                          <button className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-5 text-xs font-black uppercase tracking-widest text-black">
                            <Send size={15} /> Send
                          </button>
                        </form>
                        <p className="mt-2 text-right text-xs text-zinc-500">
                          {hint.length}/50
                        </p>
                      </div>
                    ) : (
                      <Waiting
                        message={
                          meta.hint
                            ? `Hint submitted: “${meta.hint}”`
                            : "The clue giver is preparing a hint…"
                        }
                      />
                    )}
                  </motion.section>
                )}
                {phase === "GUESS" && (
                  <motion.section
                    key="guess"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="mt-5"
                  >
                    <div className="mx-auto max-w-3xl rounded-xl border border-cyan-300/20 bg-cyan-400/[.04] px-4 py-3 text-center">
                      <p className="text-xs font-bold text-zinc-200">
                        {meta.hint
                          ? `“${meta.hint}”`
                          : "No hint was submitted—trust your instincts."}
                      </p>
                    </div>
                    <div className="mx-auto mt-3 max-w-3xl">
                      {canGuess ? (
                        <>
                          <TelepathyWheel
                            dial={dial}
                            interactive
                            onDialChange={setDialAndSync}
                            {...spectrumLabels}
                          />
                          <p className="mt-1 text-center text-xs font-bold uppercase tracking-[.2em] text-zinc-500">
                            Drag the needle along the dial
                          </p>
                          <div className="mt-3 flex justify-center">
                            <button
                              type="button"
                              onClick={() =>
                                publish("WAVELENGTH_SUBMIT_GUESS", {
                                  dialPosition: dial,
                                })
                              }
                              className="rounded-xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-8 py-4 text-xs font-black uppercase tracking-[.2em] text-black transition hover:scale-105"
                            >
                              Lock the dial
                            </button>
                          </div>
                        </>
                      ) : isClueGiver ? (
                        <>
                          <TelepathyWheel
                            target={Number(target)}
                            dial={dialValue}
                            revealTarget
                            {...spectrumLabels}
                          />
                        </>
                      ) : (
                        <>
                          <TelepathyWheel dial={dialValue} {...spectrumLabels} />
                          <Waiting
                            message={`The ${teamNames[guessingTeam] || "guessing team"} is discussing their answer…`}
                          />
                        </>
                      )}
                    </div>
                  </motion.section>
                )}
                {phase === "REVEAL" && (
                  <motion.section
                    key="reveal"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-10 text-center"
                  >
                    <motion.p
                      initial={{ y: 18 }}
                      animate={{ y: 0 }}
                      className="text-[11px] font-black uppercase tracking-[.4em] text-fuchsia-300"
                    >
                      Telepathy revealed
                    </motion.p>
                    <div className="mt-4">
                      <p className="text-sm font-bold text-zinc-300">
                        Next round starts in {formatSeconds(phaseSeconds)}
                      </p>
                      {isHost ? (
                        <button
                          type="button"
                          onClick={() => publish("WAVELENGTH_START_NEXT_ROUND")}
                          className="mt-3 rounded-xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-7 py-3 text-xs font-black uppercase tracking-[.18em] text-black transition hover:scale-105"
                        >
                          Start next round
                        </button>
                      ) : (
                        <p className="mt-2 text-xs font-semibold text-zinc-500">
                          {hostName} can start the next round early.
                        </p>
                      )}
                    </div>
                    <div className="mx-auto mt-5 max-w-2xl">
                      <TelepathyWheel
                        target={Number(target)}
                        dial={dialValue}
                        revealTarget
                        animateReveal
                        {...spectrumLabels}
                      />
                    </div>
                    <p className="mt-3 text-6xl font-black text-white">
                      +{meta.awardedPoints ?? 0}
                    </p>
                    <p className="mt-3 text-sm text-zinc-400">
                      {teamNames[guessingTeam]} now has{" "}
                      {teamScores[guessingTeam] || 0} points.
                    </p>
                  </motion.section>
                )}
              </AnimatePresence>
            </section>
          </div>
          <TeamSidebar
            players={publicState?.players || []}
            assignments={meta.teamAssignments || {}}
            teamNames={teamNames}
            teamScores={teamScores}
            currentPlayerId={playerId}
            micMutedFor={micMutedFor}
            onToggleMute={setMicMuted}
            roundNumber={Number(meta.roundNumber || 1)}
            roundLimit={Number(meta.roundLimit || 10)}
            phaseLabel={phaseLabel}
          />
        </div>
      </main>
      <ResultModal
        isOpen={phase === "COMPLETE"}
        title={resultTitle}
        players={finalTeams}
        localPlayerName={localPlayerName}
        localPlayerId={playerId}
        renderName={(team) => (
          <div>
            <p>{team.name}</p>
            <div className="mt-1 flex max-w-52 flex-wrap gap-x-2 gap-y-1">
              {(publicState?.players || [])
                .filter(
                  (member: any) => meta.teamAssignments?.[member.id] === team.id,
                )
                .map((member: any) => {
                  const isCurrentPlayer = member.id === playerId;
                  const muted = micMutedFor(member);
                  return (
                    <span
                      key={member.id}
                      className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-zinc-500"
                    >
                      {member.name}
                      {isCurrentPlayer && " (You)"}
                      <button
                        type="button"
                        aria-label={`${member.name}'s microphone is ${muted ? "muted" : "on"}`}
                        disabled={!isCurrentPlayer}
                        onClick={() => isCurrentPlayer && setMicMuted(!muted)}
                        className={`inline-flex size-5 items-center justify-center rounded border transition ${isCurrentPlayer ? "border-white/20 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-300/10" : "cursor-default border-white/10 text-zinc-500"}`}
                      >
                        {muted ? <MicOff size={11} /> : <Mic size={11} />}
                      </button>
                    </span>
                  );
                })}
            </div>
          </div>
        )}
        renderStats={(team) => (
          <p className="text-lg font-black text-cyan-300">
            {team.score} points
          </p>
        )}
        onRestart={
          isHost
            ? () =>
                stompClient?.publish({
                  destination: `/app/game/${roomId}/lobby`,
                  body: "{}",
                })
            : undefined
        }
        restartLabel="Restart"
        returnHref="/telepathy"
        returnLabel="Return to Telepathy"
        adSlot={
          <AdSlot
            slot={ADSENSE_SLOTS.results}
            fixedSize={{ width: 300, height: 250 }}
            minHeightClassName="h-[250px]"
          />
        }
        sidePanel={
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-[10px] font-mono font-bold uppercase tracking-[.22em] text-zinc-500">
                Round recap
              </p>
              <p className="text-[10px] font-bold text-zinc-500">
                Clue · score
              </p>
            </div>
            <div className="space-y-2">
              {roundResults.map((round: any) => (
                <div
                  key={`${round.roundNumber}-${round.teamId}`}
                  className="rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                      Round {round.roundNumber} ·{" "}
                      {teamNames[round.teamId] || `Team ${round.teamId}`}
                    </p>
                    <p className="shrink-0 text-sm font-black text-amber-300">
                      +{round.points}
                    </p>
                  </div>
                  <p className="mt-1 text-sm font-bold text-white">
                    “{round.clue}”
                  </p>
                </div>
              ))}
              {!roundResults.length && (
                <p className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-500">
                  No completed rounds yet.
                </p>
              )}
            </div>
          </div>
        }
      />
    </>
  );
}

function TelepathyWheel({
  target,
  dial,
  leftLabel = "Left",
  rightLabel = "Right",
  revealTarget = false,
  animateReveal = false,
  interactive = false,
  onDialChange,
}: {
  target?: number;
  dial?: number;
  leftLabel?: string;
  rightLabel?: string;
  revealTarget?: boolean;
  animateReveal?: boolean;
  interactive?: boolean;
  onDialChange?: (value: number) => void;
}) {
  const cx = 200;
  const cy = 215;
  const outer = 185;
  const clamp = (value: number) => Math.max(-100, Math.min(100, value));
  const angle = (value: number) =>
    Math.PI - ((clamp(value) + 100) / 200) * Math.PI;
  const point = (value: number, radius: number) => ({
    x: cx + radius * Math.cos(angle(value)),
    y: cy - radius * Math.sin(angle(value)),
  });
  const semicircle = () => {
    const start = point(-100, outer);
    const end = point(100, outer);
    return `M ${start.x} ${start.y} A ${outer} ${outer} 0 0 1 ${end.x} ${end.y} L ${cx} ${cy} Z`;
  };
  const scoringWedge = (from: number, to: number) => {
    const start = point(from, outer);
    const end = point(to, outer);
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${outer} ${outer} 0 0 0 ${end.x} ${end.y} Z`;
  };
  const visibleTarget = revealTarget && Number.isFinite(target);
  const [revealProgress, setRevealProgress] = useState(animateReveal ? 0 : 1);
  // The dial's -100…100 range maps to 180°. Each coloured wedge is 5°,
  // or 50 / 9 dial units, for a compact 25° scoring target.
  const wedgeWidth = 50 / 9;
  const bands = visibleTarget
    ? [
        {
          from: Number(target) - wedgeWidth * 2.5,
          to: Number(target) - wedgeWidth * 1.5,
          colour: "#fb7185",
          score: "2",
        },
        {
          from: Number(target) - wedgeWidth * 1.5,
          to: Number(target) - wedgeWidth / 2,
          colour: "#d946ef",
          score: "3",
        },
        {
          from: Number(target) - wedgeWidth / 2,
          to: Number(target) + wedgeWidth / 2,
          colour: "#67e8f9",
          score: "4",
        },
        {
          from: Number(target) + wedgeWidth / 2,
          to: Number(target) + wedgeWidth * 1.5,
          colour: "#d946ef",
          score: "3",
        },
        {
          from: Number(target) + wedgeWidth * 1.5,
          to: Number(target) + wedgeWidth * 2.5,
          colour: "#fb7185",
          score: "2",
        },
      ].filter((band) => band.to > -100 && band.from < 100)
    : [];
  const revealValue = -100 + revealProgress * 200;
  const unrevealedSector = (from: number) => {
    const start = point(from, outer);
    const end = point(100, outer);
    const isLargeArc = 100 - from > 100 ? 1 : 0;
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${outer} ${outer} 0 ${isLargeArc} 1 ${end.x} ${end.y} Z`;
  };
  const sweepTip = point(revealValue, outer + 1);

  useEffect(() => {
    if (!animateReveal) {
      setRevealProgress(1);
      return;
    }

    const duration = 2800;
    let frame = 0;
    const startedAt = performance.now();
    setRevealProgress(0);
    const reveal = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      // A gentle ease-out lets each zone register as the sweep passes it.
      setRevealProgress(1 - (1 - progress) ** 2);
      if (progress < 1) frame = requestAnimationFrame(reveal);
    };
    frame = requestAnimationFrame(reveal);
    return () => cancelAnimationFrame(frame);
  }, [animateReveal]);
  const setFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    if (!interactive || !onDialChange) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 400;
    const y = ((event.clientY - rect.top) / rect.height) * 250;
    const horizontalOffset = x - cx;
    const verticalOffset = cy - y;
    // The dial is a semicircle, so the baseline has two distinct endpoints.
    // atan2 returns a negative angle below the baseline and clamping it used to
    // turn both endpoints into the right-hand value. Keep the pointer's side
    // when it is on or below that line instead.
    const radialAngle =
      verticalOffset <= 0
        ? horizontalOffset < 0
          ? Math.PI
          : 0
        : Math.atan2(verticalOffset, horizontalOffset);
    onDialChange(Math.round(((Math.PI - radialAngle) / Math.PI) * 200 - 100));
  };
  const needle =
    typeof dial === "number"
      ? (() => {
          const tip = point(dial, outer + 2);
          const direction = { x: tip.x - cx, y: tip.y - cy };
          const length = Math.hypot(direction.x, direction.y);
          const base = {
            x: cx + (direction.x / length) * 9,
            y: cy + (direction.y / length) * 9,
          };
          const normal = { x: -direction.y / length, y: direction.x / length };
          return {
            tip,
            baseLeft: { x: base.x + normal.x * 2, y: base.y + normal.y * 2 },
            baseRight: { x: base.x - normal.x * 2, y: base.y - normal.y * 2 },
          };
        })()
      : null;

  return (
    <div className="mx-auto mt-3 max-w-xl select-none">
      <svg
        viewBox="0 0 400 250"
        className={`w-full ${interactive ? "cursor-crosshair touch-none" : ""}`}
        role="img"
        aria-label={
          interactive ? "Interactive Telepathy dial" : "Telepathy scoring wheel"
        }
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setFromPointer(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons === 1) setFromPointer(event);
        }}
      >
        <path
          d={semicircle()}
          fill="#080b10"
          stroke="#334155"
          strokeWidth="2"
        />
        <g>
          {bands.map((band) => {
            const midpoint = clamp(
              (Math.max(-100, band.from) + Math.min(100, band.to)) / 2,
            );
            const label = point(midpoint, outer * 0.68);
            return (
              <g key={`${band.from}-${band.to}`}>
                <path
                  d={scoringWedge(
                    Math.max(-100, band.from),
                    Math.min(100, band.to),
                  )}
                  fill={band.colour}
                  stroke="#0b1018"
                  strokeWidth="2"
                />
                <text
                  x={label.x}
                  y={label.y + 5}
                  textAnchor="middle"
                  className="fill-slate-950 text-[13px] font-black"
                >
                  {band.score}
                </text>
              </g>
            );
          })}
        </g>
        {animateReveal && revealProgress < 0.999 && (
          <path d={unrevealedSector(revealValue)} fill="#080b10" />
        )}
        <path
          d={`M ${cx - 84} ${cy} L ${cx + 84} ${cy}`}
          stroke="#64748b"
          strokeWidth="2"
          strokeDasharray="4 5"
          opacity=".55"
        />
        {animateReveal && revealProgress < 0.995 && (
          <path
            d={`M ${cx} ${cy} L ${sweepTip.x} ${sweepTip.y}`}
            stroke="#e2e8f0"
            strokeWidth="2"
            strokeDasharray="3 4"
            opacity=".95"
          />
        )}
        {needle && (
          <motion.path
            d={`M ${needle.baseLeft.x} ${needle.baseLeft.y} L ${needle.tip.x} ${needle.tip.y} L ${needle.baseRight.x} ${needle.baseRight.y} Z`}
            fill="#f8fafc"
            stroke="#e2e8f0"
            strokeWidth="1"
          />
        )}
        <circle
          cx={cx}
          cy={cy}
          r="10"
          fill="#0b1018"
          stroke="#cbd5e1"
          strokeWidth="3"
        />
        <text
          x="18"
          y="240"
          className="fill-slate-300 text-[10px] font-bold"
        >
          {leftLabel}
        </text>
        <text
          x="382"
          y="240"
          textAnchor="end"
          className="fill-slate-300 text-[10px] font-bold"
        >
          {rightLabel}
        </text>
      </svg>
    </div>
  );
}

function TeamSidebar({
  players,
  assignments,
  teamNames,
  teamScores,
  currentPlayerId,
  micMutedFor,
  onToggleMute,
  roundNumber,
  roundLimit,
  phaseLabel,
}: {
  players: any[];
  assignments: Record<string, string>;
  teamNames: Record<string, string>;
  teamScores: Record<string, number>;
  currentPlayerId: string;
  micMutedFor: (member: any) => boolean;
  onToggleMute: (muted: boolean) => void;
  roundNumber: number;
  roundLimit: number;
  phaseLabel: string;
}) {
  return (
    <aside className="space-y-2 border-t border-white/10 bg-black/10 px-3 py-4 xl:min-h-[calc(100vh-7.5rem)] xl:border-l xl:border-t-0 xl:pt-4">
      <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2">
        <p className="text-[10px] font-black uppercase tracking-[.24em] text-zinc-500">
          Round {roundNumber} / {roundLimit}
        </p>
        <p className="mt-0.5 text-base font-black text-amber-200">
          {phaseLabel}
        </p>
      </div>
      <p className="px-1 text-[9px] font-black uppercase tracking-[.3em] text-zinc-500">
        Live standings
      </p>
      {(["A", "B"] as const).map((team) => {
        const members = players.filter(
          (player) => assignments[player.id] === team,
        );
        const green = team === "A";
        return (
          <section
            key={team}
            className={`rounded-xl border p-3 ${green ? "border-emerald-300/35 bg-emerald-400/[.06]" : "border-rose-300/35 bg-rose-400/[.06]"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={`text-[10px] font-black uppercase tracking-[.2em] ${green ? "text-emerald-200" : "text-rose-200"}`}
                >
                  {teamNames[team] || `Team ${team}`}
                </p>
                <p className="mt-0.5 text-xl font-black text-white">
                  {teamScores[team] || 0}
                  <span className="ml-1 text-xs text-zinc-500">points</span>
                </p>
              </div>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[8px] font-black uppercase tracking-widest text-zinc-400">
                {members.length} player{members.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {members.length ? (
                members.map((member) => {
                  const self = member.id === currentPlayerId;
                  const connected = member.connected !== false;
                  const micMuted = micMutedFor(member);
                  return (
                    <div
                      key={member.id}
                      className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1"
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${connected ? "bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,.8)]" : "bg-rose-400"}`}
                      />
                      <span className="min-w-0 flex-1 truncate text-xs font-bold text-white">
                        {member.name}
                        {self && (
                          <span className="ml-1 text-[10px] font-semibold text-zinc-500">
                            (You)
                          </span>
                        )}
                      </span>
                      {!connected && (
                        <span className="text-[8px] font-black uppercase tracking-wider text-rose-200">
                          Disconnected
                        </span>
                      )}
                      {self && (
                        <button
                          type="button"
                          onClick={() => onToggleMute(!micMuted)}
                          aria-label={
                            micMuted
                              ? "Unmute your microphone"
                              : "Mute your microphone"
                          }
                          title={
                            micMuted ? "Microphone muted" : "Microphone live"
                          }
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition ${micMuted ? "border-white/15 text-zinc-400" : "border-emerald-300/50 bg-emerald-400/10 text-emerald-200"}`}
                        >
                          {micMuted ? <MicOff size={12} /> : <Mic size={12} />}
                        </button>
                      )}
                      {!self && (
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md border ${micMuted ? "border-white/10 text-zinc-500" : "border-emerald-300/35 bg-emerald-400/10 text-emerald-200"}`}
                          aria-label={
                            micMuted ? "Microphone muted" : "Microphone live"
                          }
                          title={
                            micMuted ? "Microphone muted" : "Microphone live"
                          }
                        >
                          {micMuted ? <MicOff size={12} /> : <Mic size={12} />}
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="rounded-xl border border-dashed border-white/10 px-3 py-3 text-xs text-zinc-500">
                  Waiting for players…
                </p>
              )}
            </div>
          </section>
        );
      })}
    </aside>
  );
}

function Waiting({ message }: { message: string }) {
  return (
    <div className="py-12 text-center">
      <LockKeyhole className="mx-auto animate-pulse text-zinc-600" size={26} />
      <p className="mt-4 text-sm font-semibold text-zinc-400">{message}</p>
    </div>
  );
}
