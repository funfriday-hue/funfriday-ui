"use client";

import { useEffect, useState } from "react";
import AdminSectionsNav from "./AdminSectionsNav";

type Prompt = { id: number; category: string; prompt: string; model?: string };

export default function FlockAdmin({ review = false }: { review?: boolean }) {
  const [token, setToken] = useState("");
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const base = typeof window !== "undefined" && window.location.hostname === "localhost" ? "http://localhost:8080/api" : "/api";
  useEffect(() => setToken(sessionStorage.getItem("funfriday-admin-token") || ""), []);
  const load = async () => {
    if (!token) return;
    setError("");
    const response = await fetch(`${base}/admin/flock/${review ? "prompts" : "drafts"}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) { setError(response.status === 401 ? "Admin login is required." : "Unable to load Think Like Flock prompts."); return; }
    setPrompts(await response.json());
  };
  useEffect(() => { void load(); }, [token]);
  const act = async (id: number, action: "approve" | "decline" | "delete") => {
    setBusy(id);
    const endpoint = action === "delete" ? `${base}/admin/flock/prompts/${id}` : `${base}/admin/flock/drafts/${id}/${action}`;
    const response = await fetch(endpoint, { method: action === "delete" ? "DELETE" : "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: action === "decline" ? JSON.stringify({ reason: "Declined in review" }) : undefined });
    setBusy(null);
    if (!response.ok) setError(await response.text()); else void load();
  };
  return <main className="min-h-screen bg-[#0a0a0b] px-6 pb-20 pt-28 text-white"><div className="mx-auto max-w-5xl"><p className="text-[10px] font-black uppercase tracking-[.25em] text-cyan-300">Board games control room</p><h1 className="mt-2 text-3xl font-black uppercase">{review ? "Published Think Like Flock prompts" : "Think Like Flock prompt drafts"}</h1><div className="mt-5"><AdminSectionsNav review={review} /></div>{!token && <p className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100">Sign in at <a className="underline" href="/admin">/admin</a> first, then return here.</p>}{error && <p className="mt-4 rounded-xl border border-rose-400/30 p-4 text-sm text-rose-200">{error}</p>}<div className="mt-6 grid gap-4 md:grid-cols-2">{prompts.map((item) => <article key={item.id} className="rounded-2xl border border-white/10 bg-zinc-950 p-5"><p className="text-[10px] font-black uppercase tracking-[.18em] text-fuchsia-300">{item.category}</p><p className="mt-4 text-base font-bold leading-6 text-white">“{item.prompt}”</p>{item.model && !review && <p className="mt-3 text-[10px] font-mono text-zinc-500">{item.model}</p>}<div className="mt-6 flex gap-2">{review ? <button disabled={busy === item.id} onClick={() => void act(item.id, "delete")} className="rounded-xl border border-rose-400/40 px-3 py-2 text-xs font-black uppercase text-rose-300">Delete</button> : <><button disabled={busy === item.id} onClick={() => void act(item.id, "approve")} className="rounded-xl bg-emerald-400 px-3 py-2 text-xs font-black uppercase text-black">Approve</button><button disabled={busy === item.id} onClick={() => void act(item.id, "decline")} className="rounded-xl border border-white/15 px-3 py-2 text-xs font-black uppercase">Decline</button></>}</div></article>)}</div>{token && !prompts.length && <p className="mt-6 rounded-xl border border-white/10 p-6 text-sm text-zinc-500">No {review ? "published" : "pending"} Think Like Flock prompts.</p>}</div></main>;
}
