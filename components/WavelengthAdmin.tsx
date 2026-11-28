"use client";

import { useEffect, useState } from "react";
import AdminSectionsNav from "./AdminSectionsNav";

type Card = { id: number; category: string; leftLabel: string; rightLabel: string; target?: number; model?: string };

export default function WavelengthAdmin({ review = false }: { review?: boolean }) {
  const [token, setToken] = useState("");
  const [cards, setCards] = useState<Card[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const base = typeof window !== "undefined" && window.location.hostname === "localhost" ? "http://localhost:8080/api" : "/api";
  useEffect(() => setToken(sessionStorage.getItem("funfriday-admin-token") || ""), []);
  const load = async () => {
    if (!token) return;
    setError("");
    const response = await fetch(`${base}/admin/wavelength/${review ? "cards" : "drafts"}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) { setError(response.status === 401 ? "Admin login is required." : "Unable to load Telepathy cards."); return; }
    setCards(await response.json());
  };
  useEffect(() => { void load(); }, [token]);
  const act = async (id: number, action: "approve" | "decline" | "delete") => {
    setBusy(id);
    const endpoint = action === "delete" ? `${base}/admin/wavelength/cards/${id}` : `${base}/admin/wavelength/drafts/${id}/${action}`;
    const response = await fetch(endpoint, { method: action === "delete" ? "DELETE" : "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: action === "decline" ? JSON.stringify({ reason: "Declined in review" }) : undefined });
    setBusy(null);
    if (!response.ok) setError(await response.text()); else void load();
  };
  return <main className="min-h-screen bg-[#0a0a0b] px-6 pb-20 pt-28 text-white"><div className="mx-auto max-w-6xl"><p className="text-[10px] font-black uppercase tracking-[.25em] text-cyan-300">Board games control room</p><h1 className="mt-2 text-3xl font-black uppercase">{review ? "Published Telepathy cards" : "Telepathy card drafts"}</h1><div className="mt-5"><AdminSectionsNav review={review} /></div>{!token && <p className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100">Sign in at <a className="underline" href="/admin">/admin</a> first, then return here.</p>}{error && <p className="mt-4 rounded-xl border border-rose-400/30 p-4 text-sm text-rose-200">{error}</p>}<div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map((card) => <article key={card.id} className="rounded-2xl border border-white/10 bg-zinc-950 p-5"><p className="text-[10px] font-black uppercase tracking-[.18em] text-fuchsia-300">{card.category}</p><div className="mt-5 flex items-center justify-between gap-3 text-sm font-black"><span>{card.leftLabel}</span><span className="text-cyan-300">↔</span><span className="text-right">{card.rightLabel}</span></div>{review && <p className="mt-4 text-xs text-zinc-500">Target: {card.target}</p>}<div className="mt-6 flex gap-2">{review ? <button disabled={busy === card.id} onClick={() => void act(card.id, "delete")} className="rounded-xl border border-rose-400/40 px-3 py-2 text-xs font-black uppercase text-rose-300">Delete</button> : <><button disabled={busy === card.id} onClick={() => void act(card.id, "approve")} className="rounded-xl bg-emerald-400 px-3 py-2 text-xs font-black uppercase text-black">Approve</button><button disabled={busy === card.id} onClick={() => void act(card.id, "decline")} className="rounded-xl border border-white/15 px-3 py-2 text-xs font-black uppercase">Decline</button></>}</div></article>)}</div>{token && !cards.length && <p className="mt-6 rounded-xl border border-white/10 p-6 text-sm text-zinc-500">No {review ? "published" : "pending"} Telepathy cards.</p>}</div></main>;
}
