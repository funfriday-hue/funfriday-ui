"use client";

import { useEffect, useMemo, useState } from "react";
import AdminSectionsNav from "./AdminSectionsNav";

type Attribute = { key: string; label: string; values?: string[] };
type Solution = Record<string, Record<string, string>>;
type Puzzle = { id: number; category: string; title: string; story: string; entitiesJson: string; attributesJson: string; cluesJson: string; solutionJson: string };

const parseJson = <T,>(value: string, fallback: T): T => {
  try { return JSON.parse(value) as T; } catch { return fallback; }
};

function SolvedBoard({ puzzle }: { puzzle: Puzzle }) {
  const entities = useMemo(() => parseJson<string[]>(puzzle.entitiesJson, []), [puzzle.entitiesJson]);
  const attributes = useMemo(() => parseJson<Attribute[]>(puzzle.attributesJson, []), [puzzle.attributesJson]);
  const clues = useMemo(() => parseJson<string[]>(puzzle.cluesJson, []), [puzzle.cluesJson]);
  const solution = useMemo(() => parseJson<Solution>(puzzle.solutionJson, {}), [puzzle.solutionJson]);

  if (!entities.length || !attributes.length) return <p className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100">This puzzle has invalid board data.</p>;

  return <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,.72fr)]">
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-black/40">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><h3 className="text-xs font-black uppercase tracking-[.2em] text-emerald-400">Solved board</h3><span className="text-xs font-bold text-zinc-500">Answer key</span></div>
      <div className="overflow-x-auto p-3"><table className="w-full min-w-[520px] border-collapse text-left text-sm"><thead><tr><th className="border-b border-white/10 p-3 text-xs font-black uppercase tracking-wider text-zinc-500">Subject</th>{attributes.map((attribute) => <th key={attribute.key} className="border-b border-white/10 p-3 text-xs font-black uppercase tracking-wider text-zinc-500">{attribute.label}</th>)}</tr></thead><tbody>{entities.map((entity) => <tr key={entity}><th className="border-b border-white/10 p-3 font-black text-white">{entity}</th>{attributes.map((attribute) => <td key={attribute.key} className="border-b border-white/10 p-3 font-bold text-emerald-300">{solution[entity]?.[attribute.key] || "—"}</td>)}</tr>)}</tbody></table></div>
    </section>
    <section className="rounded-2xl border border-white/10 bg-black/40 p-4"><h3 className="text-xs font-black uppercase tracking-[.2em] text-fuchsia-300">Clues</h3><ol className="mt-4 space-y-3 text-sm leading-6 text-zinc-200">{clues.map((clue, index) => <li key={`${index}-${clue}`} className="flex gap-2"><span className="font-black text-cyan-300">{index + 1}.</span><span>{clue}</span></li>)}</ol></section>
  </div>;
}

export default function LogicGridAdmin({ review = false }: { review?: boolean }) {
  const [token, setToken] = useState("");
  const [items, setItems] = useState<Puzzle[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  useEffect(() => setToken(sessionStorage.getItem("funfriday-admin-token") || ""), []);
  const base = typeof window !== "undefined" && window.location.hostname === "localhost" ? "http://localhost:8080/api" : "/api";
  const load = async () => { if (!token) return; setError(""); const response = await fetch(`${base}/admin/logic-grid/${review ? "puzzles" : "drafts"}`, { headers: { Authorization: `Bearer ${token}` } }); if (!response.ok) { setError(response.status === 401 ? "Admin login is required." : "Unable to load Logic Grid puzzles."); return; } setItems(await response.json()); };
  useEffect(() => { void load(); }, [token]);
  const action = async (id: number, actionName: "approve" | "decline" | "delete") => { setBusy(id); const endpoint = actionName === "delete" ? `${base}/admin/logic-grid/puzzles/${id}` : `${base}/admin/logic-grid/drafts/${id}/${actionName}`; const response = await fetch(endpoint, { method: actionName === "delete" ? "DELETE" : "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: actionName === "decline" ? JSON.stringify({ reason: "Declined in review" }) : undefined }); setBusy(null); if (!response.ok) setError(await response.text()); else void load(); };
  const save = async (puzzle: Puzzle) => { setBusy(puzzle.id); const response = await fetch(`${base}/admin/logic-grid/${review ? "puzzles" : "drafts"}/${puzzle.id}`, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(puzzle) }); setBusy(null); if (!response.ok) setError(await response.text()); else { setEditing(null); void load(); } };
  const change = (id: number, key: keyof Puzzle, value: string) => setItems((current) => current.map((puzzle) => puzzle.id === id ? { ...puzzle, [key]: value } : puzzle));

  return <main className="min-h-screen bg-[#0a0a0b] px-6 pb-20 pt-28 text-white"><div className="mx-auto max-w-6xl"><p className="text-[10px] font-black uppercase tracking-[.25em] text-cyan-300">Logic Grid control room</p><h1 className="mt-2 text-3xl font-black uppercase">{review ? "Published Logic Grid puzzles" : "Logic Grid drafts"}</h1><div className="mt-5"><AdminSectionsNav review={review} /></div>{!token && <p className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100">Sign in at <a className="underline" href="/admin">/admin</a> first, then return here.</p>}{error && <p className="mt-4 rounded-xl border border-rose-400/30 p-4 text-sm text-rose-200">{error}</p>}<div className="mt-6 space-y-4">{items.map((puzzle) => { const edit = editing === puzzle.id; return <article key={puzzle.id} className="rounded-2xl border border-white/10 bg-zinc-950 p-5"><p className="text-[10px] font-black uppercase tracking-[.18em] text-fuchsia-300">{puzzle.category} · {review ? "Published" : "Draft"}</p>{edit ? <div className="mt-4 grid gap-3"><input value={puzzle.title} onChange={(event) => change(puzzle.id, "title", event.target.value)} className="rounded bg-black p-3 font-bold" /><textarea value={puzzle.story || ""} onChange={(event) => change(puzzle.id, "story", event.target.value)} className="rounded bg-black p-3" rows={2} />{(["entitiesJson", "attributesJson", "cluesJson", "solutionJson"] as const).map((key) => <textarea key={key} value={puzzle[key]} onChange={(event) => change(puzzle.id, key, event.target.value)} className="min-h-28 rounded bg-black p-3 font-mono text-xs" />)}<SolvedBoard puzzle={puzzle} /></div> : <><h2 className="mt-2 text-xl font-black">{puzzle.title}</h2><p className="mt-2 text-sm text-zinc-400">{puzzle.story}</p><SolvedBoard puzzle={puzzle} /></>}<div className="mt-5 flex flex-wrap gap-3">{edit ? <><button onClick={() => void save(puzzle)} className="rounded-xl bg-cyan-300 px-4 py-2 text-xs font-black uppercase text-black">Save</button><button onClick={() => setEditing(null)} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-black uppercase">Cancel</button></> : <><button onClick={() => setEditing(puzzle.id)} className="rounded-xl border border-cyan-300/40 px-4 py-2 text-xs font-black uppercase text-cyan-200">Edit puzzle</button>{review ? <button disabled={busy === puzzle.id} onClick={() => { if (confirm(`Delete “${puzzle.title}”?`)) void action(puzzle.id, "delete"); }} className="rounded-xl border border-rose-400/40 px-4 py-2 text-xs font-black uppercase text-rose-300">Delete</button> : <><button disabled={busy === puzzle.id} onClick={() => void action(puzzle.id, "approve")} className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black uppercase text-black">Approve & publish</button><button disabled={busy === puzzle.id} onClick={() => void action(puzzle.id, "decline")} className="rounded-xl border border-rose-400/40 px-4 py-2 text-xs font-black uppercase text-rose-300">Decline</button></>}</>}</div></article>; })}{token && !items.length && <p className="rounded-xl border border-white/10 p-6 text-sm text-zinc-500">No {review ? "published" : "pending"} Logic Grid puzzles.</p>}</div></div></main>;
}
