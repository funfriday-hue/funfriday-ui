"use client";

import { useEffect, useMemo, useState } from "react";
import ResultModal, { formatTimeElapsed } from "../ResultModal";
import AdSlot from "../AdSlot";
import { ADSENSE_SLOTS } from "@/lib/adsense";

type Attribute = { key: string; label: string; values: string[] };
type Answers = Record<string, Record<string, string>>;
type DragItem = { attribute: string; value: string; sourceEntity?: string };

export default function LogicGrid({
  roomId,
  playerId,
  stompClient,
  publicState,
  privateState,
  isHost,
}: {
  roomId: string;
  playerId: string;
  stompClient: any;
  publicState: any;
  privateState: any;
  isHost?: boolean;
}) {
  const meta = publicState?.gameSpecificPublicData || {};
  const players = Array.isArray(publicState?.players)
    ? publicState.players
    : [];
  const me =
    privateState?.self ||
    players.find((player: any) => String(player.id) === String(playerId)) ||
    {};
  const [answers, setAnswers] = useState<Answers>({});
  const [now, setNow] = useState(Date.now());
  const [dragging, setDragging] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [dragPoint, setDragPoint] = useState({ x: -100, y: -100 });
  const [confirmAction, setConfirmAction] = useState<"reset" | "giveUp" | null>(
    null,
  );
  const [crossedClues, setCrossedClues] = useState<Set<number>>(
    () => new Set(),
  );
  const [hoveredClue, setHoveredClue] = useState<number | null>(null);
  useEffect(
    () => setAnswers(privateState?.privateGameData?.answers || {}),
    [privateState],
  );
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const attrs = (meta.attributes || []) as Attribute[];
  const entities = (meta.entities || []) as string[];
  const startsAt = Number(meta.playStartsAtMillis || 0);
  const starting = startsAt > now;
  const elapsed = Math.max(0, Math.floor((now - startsAt) / 1000));
  const time = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const solution = privateState?.privateGameData?.solution as
    Record<string, Record<string, string>> | undefined;
  const status = (privateState?.privateGameData?.status ||
    me.status ||
    "ACTIVE") as string;
  const incorrectAttempt = Boolean(
    privateState?.privateGameData?.incorrectAttempt,
  );
  const isFinished = status === "COMPLETED" || status === "GIVEN_UP";
  const finalElapsedSeconds = Math.floor(
    Number(
      me?.stats?.completionTimeMillis ??
        (me?.stats?.timeElapsedSeconds || 0) * 1000,
    ) / 1000,
  );
  const locked = starting || Boolean(solution);
  const totalValues = entities.length * attrs.length;
  const standings = useMemo(
    () =>
      [...players].sort((first: any, second: any) => {
        const firstCompleted = first.status === "COMPLETED";
        const secondCompleted = second.status === "COMPLETED";
        if (firstCompleted !== secondCompleted) return firstCompleted ? -1 : 1;
        const firstScore = Number(
          first.stats?.valuesSolved ?? first.score ?? 0,
        );
        const secondScore = Number(
          second.stats?.valuesSolved ?? second.score ?? 0,
        );
        if (firstScore !== secondScore) return secondScore - firstScore;
        const firstTime = Number(
          first.stats?.completionTimeMillis ??
            (first.stats?.timeElapsedSeconds || 0) * 1000,
        );
        const secondTime = Number(
          second.stats?.completionTimeMillis ??
            (second.stats?.timeElapsedSeconds || 0) * 1000,
        );
        return firstTime - secondTime;
      }),
    [players],
  );
  const assigned = useMemo(
    () =>
      new Set(
        attrs.flatMap((attribute) =>
          entities
            .map((entity) => answers[entity]?.[attribute.key])
            .filter(Boolean)
            .map((value) => `${attribute.key}:${value}`),
        ),
      ),
    [answers, attrs, entities],
  );
  const sync = (next: Answers) => {
    setAnswers(next);
    stompClient?.publish({
      destination: `/app/game/${roomId}/move`,
      body: JSON.stringify({
        type: "LOGIC_GRID_SYNC",
        playerId,
        answers: next,
      }),
    });
  };
  const drop = (entity: string, attribute: Attribute, item: DragItem) => {
    if (locked || item.attribute !== attribute.key) return;
    const current = answers[entity]?.[attribute.key];
    const next: Answers = {
      ...answers,
      [entity]: { ...(answers[entity] || {}), [attribute.key]: item.value },
    };
    if (item.sourceEntity && item.sourceEntity !== entity) {
      next[item.sourceEntity] = {
        ...(answers[item.sourceEntity] || {}),
        [attribute.key]: current || "",
      };
    }
    sync(next);
    setDragging(null);
    setDropTarget(null);
    setDragPoint({ x: -100, y: -100 });
  };
  const confirm = () => {
    if (confirmAction === "reset") sync({});
    if (confirmAction === "giveUp")
      stompClient?.publish({
        destination: `/app/game/${roomId}/move`,
        body: JSON.stringify({ type: "LOGIC_GRID_GIVE_UP", playerId }),
      });
    setConfirmAction(null);
  };
  const dragStart = (item: DragItem) => (event: React.DragEvent) => {
    if (locked) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", JSON.stringify(item));
    setDragging(item);
    setDragPoint({ x: event.clientX, y: event.clientY });
  };
  const dragMove = (event: React.DragEvent) => {
    if (event.clientX || event.clientY)
      setDragPoint({ x: event.clientX, y: event.clientY });
  };
  const dragEnd = () => {
    setDragging(null);
    setDropTarget(null);
    setDragPoint({ x: -100, y: -100 });
  };

  return (
    <>
      {starting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-6 text-center backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-cyan-400/30 bg-cyan-400/10 p-8 shadow-2xl">
            <p className="text-xs font-black uppercase tracking-[.4em] text-cyan-300">
              Starting Logic Grid
            </p>
            <p className="mt-5 text-sm font-black uppercase tracking-[.3em] text-zinc-300">
              Begins in
            </p>
            <p className="mt-1 text-6xl font-black text-cyan-300">
              {Math.max(0, Math.ceil((startsAt - now) / 1000))}
            </p>
          </div>
        </div>
      )}
      <main className="mx-auto min-h-full w-full max-w-7xl overflow-y-auto px-5 pb-6 pt-20 text-white">
        <div className="border-b border-white/10 pb-3">
          <p className="text-xs font-black uppercase tracking-[.25em] text-cyan-300">
            Logic Grid
          </p>
          <h1 className="mt-1 text-3xl font-black uppercase sm:text-4xl">
            {meta.title}
          </h1>
        </div>
        <section
          className="mt-3 flex items-stretch rounded-2xl border border-white/10 bg-zinc-950/70"
          aria-label="Game status"
        >
          <div className="min-w-0 flex-1 p-3 sm:px-5">
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-zinc-500">
              Race time
            </p>
            <p className="mt-1 text-2xl font-black text-cyan-300">
              {starting
                ? `0:${String(Math.max(0, Math.ceil((startsAt - now) / 1000))).padStart(2, "0")}`
                : time}
            </p>
          </div>
          <div className="flex items-center gap-2 border-l border-white/10 p-3 sm:px-5">
            <button
              onClick={() => setConfirmAction("reset")}
              disabled={locked || Object.keys(answers).length === 0}
              className="rounded-xl border border-white/20 px-4 py-2 text-xs font-black uppercase tracking-widest text-zinc-200 transition hover:border-white/45 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset
            </button>
            <button
              onClick={() => setConfirmAction("giveUp")}
              disabled={locked}
              className="rounded-xl border border-rose-400/50 px-4 py-2 text-xs font-black uppercase tracking-widest text-rose-300 transition hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Give up
            </button>
          </div>
        </section>
        {incorrectAttempt && !solution && (
          <section className="mt-5 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 text-center text-amber-100">
            <p className="text-lg font-black uppercase">
              Incorrect — keep editing
            </p>
            <p className="mt-1 text-sm text-amber-100/75">
              Every cell is filled, but one or more deductions are wrong.
            </p>
          </section>
        )}
        {status && status !== "ACTIVE" && (
          <section
            className={`mt-5 rounded-2xl border p-4 text-center ${status === "COMPLETED" ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : "border-rose-400/40 bg-rose-400/10 text-rose-200"}`}
          >
            <p className="text-lg font-black uppercase">
              {status === "COMPLETED"
                ? "Correct — puzzle complete"
                : "Puzzle given up"}
            </p>
          </section>
        )}
        <div
          className={`mt-4 grid gap-4 ${attrs.length >= 4 ? "xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]" : "xl:grid-cols-[minmax(0,1fr)_340px]"}`}
        >
          <section className="min-w-0 rounded-2xl border border-white/10 bg-zinc-950 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-black uppercase tracking-[.2em] text-cyan-300">
                Your deductions
              </h2>
              <p className="text-xs text-zinc-500">
                Drag items into the matching column
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr>
                    <th className="w-[17%] border-b border-white/10 p-2 text-[10px] font-black uppercase tracking-wider text-zinc-500 sm:p-3 sm:text-xs">
                      Subject
                    </th>
                    {attrs.map((a) => (
                      <th
                        key={a.key}
                        className="w-[27.66%] border-b border-white/10 p-2 text-[10px] font-black uppercase tracking-wider text-zinc-500 sm:p-3 sm:text-xs"
                      >
                        {a.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entities.map((entity) => (
                    <tr key={entity}>
                      <th className="border-b border-white/10 p-2 text-xs font-black sm:p-3 sm:text-sm">
                        {entity}
                      </th>
                      {attrs.map((attribute) => {
                        const value = answers[entity]?.[attribute.key];
                        const target = `${entity}:${attribute.key}`;
                        const accepting = dragging?.attribute === attribute.key;
                        return (
                          <td
                            key={attribute.key}
                            className="border-b border-white/10 p-1 sm:p-2"
                          >
                            <div
                              onDragOver={(event) => {
                                if (accepting && !locked) {
                                  event.preventDefault();
                                  setDropTarget(target);
                                  dragMove(event);
                                }
                              }}
                              onDrop={(event) => {
                                event.preventDefault();
                                const raw =
                                  event.dataTransfer.getData("text/plain");
                                try {
                                  drop(entity, attribute, JSON.parse(raw));
                                } catch {
                                  dragEnd();
                                }
                              }}
                              className={`flex min-h-12 min-w-0 items-center justify-between rounded-lg border px-2 transition-all duration-150 sm:min-h-14 sm:rounded-xl sm:px-3 ${dropTarget === target ? "scale-[1.025] border-cyan-300 bg-cyan-300/20 shadow-[0_0_24px_rgba(34,211,238,.22)]" : "border-white/10 bg-black"} ${accepting ? "border-dashed ring-1 ring-cyan-300/20" : ""}`}
                            >
                              <span
                                draggable={Boolean(value) && !locked}
                                onDragStart={
                                  value
                                    ? dragStart({
                                        attribute: attribute.key,
                                        value,
                                        sourceEntity: entity,
                                      })
                                    : undefined
                                }
                                onDrag={dragMove}
                                onDragEnd={dragEnd}
                                className={`min-w-0 truncate text-xs font-bold transition sm:text-sm ${value ? "cursor-grab text-cyan-100 active:cursor-grabbing" : "text-zinc-600"}`}
                              >
                                {value || "Drop item here"}
                              </span>
                              {value && (
                                <button
                                  onClick={() =>
                                    sync({
                                      ...answers,
                                      [entity]: {
                                        ...(answers[entity] || {}),
                                        [attribute.key]: "",
                                      },
                                    })
                                  }
                                  disabled={locked}
                                  className="ml-1 shrink-0 text-sm text-zinc-500 hover:text-rose-300"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 border-t border-white/10 pt-3">
              <h3 className="text-sm font-black uppercase tracking-[.2em] text-amber-200">
                Items
              </h3>
              <p className="sr-only">
                Pick up an item, follow the cyan drop guide, and release it in
                the same category. Drag a placed item to move it between
                players.
              </p>
              <div
                className={`mt-2 grid gap-2 ${attrs.length >= 4 ? "sm:grid-cols-2 2xl:grid-cols-4" : "sm:grid-cols-3"}`}
              >
                {attrs.map((attribute) => (
                  <div
                    key={attribute.key}
                    className="rounded-lg border border-white/10 bg-black/30 p-2"
                  >
                    <p className="text-[10px] font-black uppercase tracking-[.18em] text-zinc-500">
                      {attribute.label}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {attribute.values.map((value) => {
                        const used = assigned.has(`${attribute.key}:${value}`);
                        return (
                          <span
                            key={value}
                            draggable={!locked && !used}
                            onDragStart={dragStart({
                              attribute: attribute.key,
                              value,
                            })}
                            onDrag={dragMove}
                            onDragEnd={dragEnd}
                            className={`rounded-md border px-2.5 py-1 text-xs font-bold transition-all duration-200 ${used ? "cursor-not-allowed border-white/5 bg-white/[.02] text-zinc-700 line-through" : "cursor-grab border-amber-200/35 bg-amber-200/10 text-amber-100 shadow-lg hover:-translate-y-0.5 hover:border-amber-200/80 hover:bg-amber-200/20 active:scale-95 active:cursor-grabbing"}`}
                          >
                            {value}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <aside className="min-w-0 space-y-3">
            <section className="rounded-2xl border border-white/10 bg-zinc-950 p-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-cyan-300">
                Story
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-zinc-300">
                {meta.story ||
                  "Use the evidence below to complete every row of the grid."}
              </p>
            </section>
            <section className="rounded-2xl border border-white/10 bg-zinc-950 p-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-fuchsia-300">
                Clues
              </h2>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[13px] leading-6 text-zinc-200">
                {(meta.clues || []).map((clue: string, i: number) => {
                  const crossed = crossedClues.has(i);
                  const preview = crossed || hoveredClue === i;
                  return (
                    <li
                      key={i}
                      onMouseEnter={() => setHoveredClue(i)}
                      onMouseLeave={() => setHoveredClue(null)}
                      onClick={() =>
                        setCrossedClues((current) => {
                          const next = new Set(current);
                          if (next.has(i)) next.delete(i);
                          else next.add(i);
                          return next;
                        })
                      }
                      className={`cursor-pointer select-none rounded-md px-1.5 py-0.5 transition-colors duration-150 ${preview ? "text-zinc-500 line-through decoration-cyan-300/70 decoration-2" : "hover:bg-white/[.03]"}`}
                      aria-pressed={crossed}
                    >
                      {clue}
                    </li>
                  );
                })}
              </ol>
            </section>
          </aside>
        </div>
        {dragging && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-cyan-200 bg-cyan-300 px-4 py-2.5 text-sm font-black text-black shadow-[0_0_30px_rgba(34,211,238,.55)]"
            style={{ left: dragPoint.x, top: dragPoint.y }}
          >
            {dragging.value}
          </div>
        )}
        {confirmAction && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logic-grid-confirm-title"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm"
          >
            <section className="w-full max-w-md rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl">
              <p
                className={`text-xs font-black uppercase tracking-[.2em] ${confirmAction === "giveUp" ? "text-rose-300" : "text-cyan-300"}`}
              >
                {confirmAction === "giveUp"
                  ? "End this attempt"
                  : "Reset deduction grid"}
              </p>
              <h2
                id="logic-grid-confirm-title"
                className="mt-3 text-xl font-black"
              >
                {confirmAction === "giveUp"
                  ? "Reveal the solution?"
                  : "Clear your current deductions?"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                {confirmAction === "giveUp"
                  ? "Your current attempt will end and the completed solution will be shown."
                  : "Every placed item will return to the item tray. Your timer will continue."}
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setConfirmAction(null)}
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-zinc-200 transition hover:bg-white/5"
                >
                  Keep playing
                </button>
                <button
                  onClick={confirm}
                  className={`rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-widest transition ${confirmAction === "giveUp" ? "bg-rose-400 text-black hover:bg-rose-300" : "bg-cyan-300 text-black hover:bg-cyan-200"}`}
                >
                  {confirmAction === "giveUp" ? "Give up" : "Reset grid"}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
      <ResultModal
        isOpen={isFinished}
        title={
          status === "COMPLETED" ? "Logic Grid Complete" : "Logic Grid Ended"
        }
        players={standings}
        localPlayerName={me.name || "You"}
        localPlayerId={playerId}
        onRestart={
          isHost
            ? () =>
                stompClient?.publish({
                  destination: `/app/game/${roomId}/restart`,
                  body: "{}",
                })
            : undefined
        }
        restartLabel="Restart"
        returnHref="/logic-grid"
        returnLabel="Return to Logic Grid"
        adSlot={
          <AdSlot
            slot={ADSENSE_SLOTS.results}
            fixedSize={{ width: 300, height: 250 }}
            minHeightClassName="h-[250px]"
          />
        }
        sidePanel={
          <div className="h-full">
            <h3 className="mb-4 text-center text-[10px] font-black uppercase tracking-widest text-emerald-400">
              Correct solution
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr>
                    <th className="border-b border-white/10 p-3 text-xs font-black uppercase tracking-wider text-zinc-500">
                      Subject
                    </th>
                    {attrs.map((a) => (
                      <th
                        key={a.key}
                        className="border-b border-white/10 p-3 text-xs font-black uppercase tracking-wider text-zinc-500"
                      >
                        {a.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entities.map((entity) => (
                    <tr key={entity}>
                      <th className="border-b border-white/10 p-3 font-black text-white">
                        {entity}
                      </th>
                      {attrs.map((a) => (
                        <td
                          key={a.key}
                          className="border-b border-white/10 p-3 font-bold text-emerald-300"
                        >
                          {solution?.[entity]?.[a.key] || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        }
        renderStats={(player: any) => {
          const solved = Number(
            player.stats?.valuesSolved ?? player.score ?? 0,
          );
          const seconds = Math.floor(
            Number(
              player.stats?.completionTimeMillis ??
                (player.stats?.timeElapsedSeconds || 0) * 1000,
            ) / 1000,
          );
          return (
            <>
              <p className="text-sm font-black text-cyan-300">
                {solved}/{totalValues} score
              </p>
              {player.status === "COMPLETED" && (
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  {formatTimeElapsed(seconds)}
                </p>
              )}
            </>
          );
        }}
      />
    </>
  );
}
