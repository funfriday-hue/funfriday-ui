"use client";

import { motion } from "framer-motion";
import { Check, Copy, Mic, MicOff, Pencil, Users } from "lucide-react";
import { useMemo, useState } from "react";

type Props = {
  roomData: any;
  currentPlayerId: string;
  stompClient: any;
  sendMessage?: (destination: string, body: object) => void;
};

export default function WavelengthLobby({
  roomData,
  currentPlayerId,
  stompClient,
  sendMessage,
}: Props) {
  const room = roomData?.room || roomData?.gameState || roomData;
  const meta = room?.gameSpecificPublicData || {};
  const players = Array.isArray(room?.players)
    ? room.players
    : Object.values(room?.playerMap || {});
  const assignments: Record<string, string> = meta.teamAssignments || {};
  const names: Record<string, string> = meta.teamNames || {
    A: "Team A",
    B: "Team B",
  };
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [micMutedOverride, setMicMutedOverride] = useState<boolean | null>(
    null,
  );
  const mine = assignments[currentPlayerId];
  const counts = useMemo(
    () => ({
      A: Object.values(assignments).filter((value) => value === "A").length,
      B: Object.values(assignments).filter((value) => value === "B").length,
    }),
    [assignments],
  );
  const isHost =
    room?.host?.id === currentPlayerId ||
    players.some(
      (player: any) =>
        player.id === currentPlayerId && (player.host || player.isHost),
    );
  const valid =
    players.length >= 4 &&
    players.length <= 14 &&
    counts.A >= 2 &&
    counts.B >= 2 &&
    Math.abs(counts.A - counts.B) <= 1 &&
    Object.keys(assignments).length === players.length;
  const publish = (destination: string, body: object) => {
    const target = `/app/game/${room.roomId}/${destination}`;
    if (sendMessage) {
      sendMessage(target, body);
      return;
    }
    stompClient?.publish({ destination: target, body: JSON.stringify(body) });
  };
  const selectTeam = (teamId: string) => publish("team", { teamId });
  const start = () =>
    stompClient?.publish({
      destination: `/app/game/${room.roomId}/start`,
      body: JSON.stringify({ gameMode: "WAVELENGTH", genericProperties: {} }),
    });
  const teamPlayers = (teamId: string) =>
    players.filter((player: any) => assignments[player.id] === teamId);
  const micMutedFor = (member: any) =>
    member.id === currentPlayerId && micMutedOverride !== null
      ? micMutedOverride
      : member.micMuted !== false;
  const copy = async () => {
    await navigator.clipboard.writeText(room.roomId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <main className="min-h-[100dvh] w-full overflow-y-auto bg-[#08080d] px-4 pb-8 pt-20 text-white">
      <div className="mx-auto max-w-6xl">
        <motion.header
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <p className="text-[11px] font-black uppercase tracking-[.45em] text-fuchsia-300">
            Board Games / Live Lobby
          </p>
          <h1 className="mt-2 text-4xl font-black uppercase tracking-tight sm:text-5xl">
            <span className="text-cyan-300">Tele</span>pathy
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-xs leading-5 text-zinc-400">
            Form two balanced teams, then read the room together. First team to
            10 points—or the leader after 10 rounds—wins.
          </p>
        </motion.header>

        <section className="mx-auto mt-4 flex w-fit items-center gap-3 rounded-xl border border-white/10 bg-white/[.03] px-4 py-2">
          <span className="text-[10px] font-black uppercase tracking-[.25em] text-zinc-500">
            Room code
          </span>
          <strong className="font-mono text-xl tracking-[.25em] text-cyan-200">
            {room?.roomId}
          </strong>
          <button
            type="button"
            onClick={copy}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Copy room code"
          >
            {copied ? (
              <Check size={16} className="text-emerald-300" />
            ) : (
              <Copy size={16} />
            )}
          </button>
        </section>

        <section className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p
            className={`text-xs font-bold ${valid ? "text-emerald-300" : "text-zinc-500"}`}
          >
            {valid
              ? "Teams are balanced and ready to play."
              : `Need 4–14 players, 2+ per team and no team-size gap larger than one. (${counts.A} vs ${counts.B})`}
          </p>
          {isHost ? (
            <button
              type="button"
              disabled={!valid}
              onClick={start}
              className="rounded-xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-6 py-3 text-xs font-black uppercase tracking-[.22em] text-black transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:grayscale disabled:opacity-40"
            >
              Start game
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-center text-[10px] font-black uppercase tracking-widest text-zinc-500">
              <Users size={14} /> Waiting for host
            </div>
          )}
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-2">
          {(["A", "B"] as const).map((teamId, index) => {
            const members = teamPlayers(teamId);
            const selectedTeamStyle =
              teamId === "A"
                ? "border-cyan-300/80 bg-cyan-400/10"
                : "border-fuchsia-300/80 bg-fuchsia-400/10";
            return (
              <motion.article
                key={teamId}
                initial={{ opacity: 0, x: index ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.08 }}
                className={`rounded-2xl border p-4 sm:p-5 ${mine === teamId ? selectedTeamStyle : "border-white/10 bg-zinc-950/80"}`}
              >
                <div className="flex items-center gap-3">
                  {editing === teamId ? (
                    <>
                      <input
                        autoFocus
                        maxLength={24}
                        value={draftName}
                        onChange={(event) => setDraftName(event.target.value)}
                        className="w-full max-w-sm rounded-lg border border-white/15 bg-black px-3 py-1.5 text-xl font-black uppercase text-white outline-none focus:border-white/50"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (draftName.trim()) {
                            publish("team-name", {
                              teamId,
                              teamName: draftName.trim(),
                            });
                            setEditing(null);
                          }
                        }}
                        className="rounded-lg border border-emerald-300/50 bg-emerald-300/10 p-1.5 text-emerald-200 hover:bg-emerald-300/20"
                        aria-label={`Save ${names[teamId]}`}
                      >
                        <Check size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <h2 className="text-xl font-black uppercase">
                        {names[teamId]}
                      </h2>
                      {(mine === teamId || isHost) && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(teamId);
                            setDraftName(names[teamId]);
                          }}
                          className="rounded-lg border border-white/15 p-1.5 text-zinc-400 hover:text-white"
                          aria-label={`Rename ${names[teamId]}`}
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                    </>
                  )}
                </div>
                <div className="mt-3 space-y-1.5">
                  {members.length ? (
                    members.map((member: any) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between rounded-lg border border-white/5 bg-black/30 px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {member.connected === false && (
                            <span className="shrink-0 rounded-full border border-zinc-600 bg-zinc-800 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-zinc-300">
                              Disconnected
                            </span>
                          )}
                          <span className="truncate text-sm font-bold">
                            {member.name || member.playerName}
                            {member.id === currentPlayerId && (
                              <span className="ml-1 text-xs font-semibold text-zinc-500">
                                (You)
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="ml-3 flex shrink-0 items-center gap-1.5">
                          {member.id === currentPlayerId ? (
                            <button
                              type="button"
                              onClick={() => {
                                const muted = !micMutedFor(member);
                                setMicMutedOverride(muted);
                                publish("mic", { muted });
                              }}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${micMutedFor(member) ? "border-white/15 text-zinc-400" : "border-emerald-300/50 bg-emerald-400/10 text-emerald-200"}`}
                              aria-label={
                                micMutedFor(member)
                                  ? "Unmute your microphone"
                                  : "Mute your microphone"
                              }
                              title={
                                micMutedFor(member)
                                  ? "Microphone muted"
                                  : "Microphone live"
                              }
                            >
                              {micMutedFor(member) ? (
                                <MicOff size={14} />
                              ) : (
                                <Mic size={14} />
                              )}
                            </button>
                          ) : (
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${micMutedFor(member) ? "border-white/10 text-zinc-500" : "border-emerald-300/35 bg-emerald-400/10 text-emerald-200"}`}
                              aria-label={
                                micMutedFor(member)
                                  ? "Microphone muted"
                                  : "Microphone live"
                              }
                              title={
                                micMutedFor(member)
                                  ? "Microphone muted"
                                  : "Microphone live"
                              }
                            >
                              {micMutedFor(member) ? (
                                <MicOff size={14} />
                              ) : (
                                <Mic size={14} />
                              )}
                            </span>
                          )}
                          {member.id === room?.host?.id && (
                            <span className="text-[9px] font-black uppercase tracking-widest text-amber-300">
                              Host
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-lg border border-dashed border-white/10 px-3 py-3 text-xs text-zinc-500">
                      No one has joined this team yet.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={counts[teamId] >= 7 && mine !== teamId}
                  onClick={() => selectTeam(teamId)}
                  className={`mt-3 w-full rounded-lg px-4 py-2.5 text-[11px] font-black uppercase tracking-[.18em] transition disabled:opacity-40 ${mine === teamId ? "bg-white text-black" : teamId === "A" ? "border border-cyan-300/50 text-cyan-200 hover:bg-cyan-400/15" : "border border-fuchsia-300/50 text-fuchsia-200 hover:bg-fuchsia-400/15"}`}
                >
                  {mine === teamId
                    ? "You joined this team"
                    : `Join ${names[teamId]}`}
                </button>
              </motion.article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
