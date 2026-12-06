// Navbar.tsx
"use client";
import Link from 'next/link';
import Image from 'next/image';
import { QUIZ_PAGES } from '@/lib/quiz-pages';
import GoogleSignIn from '@/components/GoogleSignIn';
import { ChevronDown, Users } from 'lucide-react';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const NAV_GROUPS = [
  { label: 'Quiz Royale', items: QUIZ_PAGES.filter((page) => page.gameType === 'QUIZ_ROYALE').map((page) => ({ label: page.name, href: `/${page.slug}` })) },
  { label: 'Mind Games', items: QUIZ_PAGES.filter((page) => ['WORDLE', 'SUDOKU', 'CROSSWORD', 'LOGIC_GRID'].includes(page.gameType)).map((page) => ({ label: page.name, href: `/${page.slug}` })) },
  { label: 'Board Games', items: [{ label: 'Telepathy', href: '/telepathy' }, { label: 'Think Like Flock', href: '/flock-together' }] },
];

export default function Navbar() {
  const router = useRouter();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinName, setJoinName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const closeTimer = useRef<number | null>(null);
  useEffect(() => setJoinName(Cookies.get('playerName') ?? ''), []);
  const showGroup = (label: string) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setOpenGroup(label);
  };
  const scheduleClose = () => {
    closeTimer.current = window.setTimeout(() => setOpenGroup(null), 180);
  };
  const openJoinWithCode = () => {
    setJoinError('');
    setRoomCode('');
    setJoinOpen(true);
  };
  const closeJoinWithCode = () => {
    setJoinOpen(false);
  };
  useEffect(() => {
    if (!joinOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !joining) closeJoinWithCode();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [joinOpen, joining]);
  const joinRoom = async (event: FormEvent) => {
    event.preventDefault();
    if (!joinName.trim() || !roomCode.trim()) {
      setJoinError('Enter your name and room code to continue.');
      return;
    }
    setJoining(true);
    setJoinError('');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const baseApiUrl = window.location.hostname === 'localhost' ? 'http://localhost:8080/api' : '/api';
      const response = await fetch(`${baseApiUrl}/rooms/join/${roomCode.trim().toUpperCase()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ playerName: joinName.trim() }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error((await response.text()) || 'Unable to join this room.');
      const room = await response.json();
      const roomId = room.roomId || roomCode.trim().toUpperCase();
      Cookies.set('playerName', joinName.trim(), { expires: 1, path: '/' });
      sessionStorage.setItem('funfriday-room-admission', roomId);
      setJoinOpen(false);
      router.push(`/room/${roomId}`);
    } catch (error) {
      setJoinError(
        error instanceof DOMException && error.name === 'AbortError'
          ? 'The room server took too long to respond. Please try again.'
          : error instanceof Error
            ? error.message
            : 'Unable to join this room.',
      );
    } finally {
      window.clearTimeout(timeout);
      setJoining(false);
    }
  };

  return (
    <nav className="fixed inset-x-0 top-0 z-[100] border-b border-white/10 bg-[#0a0a0b]/95 shadow-lg shadow-black/20 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="FunFriday home"
          className="shrink-0 transition-transform hover:scale-105 active:scale-95"
        >
          <Image
            src="/logo.png"
            alt="FunFriday"
            width={70}
            height={70}
            className="h-auto w-11 drop-shadow-2xl sm:w-14"
            priority
          />
        </Link>

        <div className="min-w-0 flex-1 overflow-visible max-sm:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex min-w-max items-center gap-1 sm:justify-center sm:gap-2">
            {NAV_GROUPS.map((group) => {
              const open = openGroup === group.label;
              return <div key={group.label} className="relative" onMouseEnter={() => showGroup(group.label)} onMouseLeave={scheduleClose}>
                <button type="button" aria-expanded={open} aria-haspopup="menu" onFocus={() => showGroup(group.label)} onClick={() => setOpenGroup(open ? null : group.label)} className={`flex items-center gap-1 rounded-lg px-3 py-2 text-[10px] font-black uppercase tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:text-[11px] ${open ? 'bg-white/10 text-cyan-300' : 'text-zinc-300 hover:bg-white/10 hover:text-cyan-300'}`}>{group.label}<ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`}/></button>
                <div role="menu" className={`absolute left-0 top-full z-[120] min-w-52 pt-2 transition-all duration-200 ${open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
                  <div className="rounded-xl border border-white/10 bg-zinc-950 p-2 shadow-2xl shadow-black/60">
                  {group.items.map((item) => <Link key={item.href} role="menuitem" href={item.href} onClick={() => setOpenGroup(null)} className="block rounded-lg px-3 py-2 text-xs font-bold text-zinc-300 transition hover:bg-white/10 hover:text-cyan-200">{item.label}</Link>)}
                  </div>
                </div>
              </div>;
            })}
          </div>
        </div>
        <button
          type="button"
          onClick={openJoinWithCode}
          className="hidden shrink-0 items-center gap-2 rounded-lg border border-fuchsia-300/50 bg-fuchsia-400/10 px-3 py-2 text-[10px] font-black uppercase tracking-wide text-fuchsia-100 transition hover:bg-fuchsia-400/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300 md:inline-flex"
        >
          <Users size={14} /> Join with code
        </button>
        <div className="hidden shrink-0 sm:block">
          <GoogleSignIn />
        </div>
      </div>
      {joinOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 px-5 py-20 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="join-room-title">
          <form onSubmit={joinRoom} className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-zinc-950 p-7 shadow-2xl sm:p-9">
            <button type="button" onClick={closeJoinWithCode} disabled={joining} aria-label="Close join room" className="absolute right-5 top-5 rounded-lg px-2 py-1 text-zinc-500 transition hover:bg-white/10 hover:text-white disabled:opacity-50">×</button>
            <div className="flex size-11 items-center justify-center rounded-xl border border-cyan-300/30 bg-cyan-300/10 text-cyan-200"><Users size={22} /></div>
            <p className="mt-6 text-[11px] font-black uppercase tracking-[.28em] text-fuchsia-300">FunFriday / live room</p>
            <h2 id="join-room-title" className="mt-2 text-3xl font-black uppercase text-white">Join with code</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">Enter the room code shared by your host. You’ll stay on this page until the room opens.</p>
            <label className="mt-6 block text-[11px] font-black uppercase tracking-widest text-zinc-500">Your name
              <input value={joinName} onChange={(event) => setJoinName(event.target.value)} maxLength={40} autoFocus placeholder="Your name" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-base font-bold normal-case tracking-normal text-white outline-none transition focus:border-cyan-300" />
            </label>
            <label className="mt-4 block text-[11px] font-black uppercase tracking-widest text-zinc-500">Room code
              <input value={roomCode} onChange={(event) => setRoomCode(event.target.value.toUpperCase())} maxLength={12} placeholder="ABC123" className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-center font-mono text-lg font-black tracking-[.3em] text-cyan-200 outline-none transition focus:border-cyan-300" />
            </label>
            {joinError && <p className="mt-4 text-sm normal-case tracking-normal text-rose-300">{joinError}</p>}
            <button disabled={joining} className="mt-6 w-full rounded-xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-5 py-4 text-xs font-black uppercase tracking-[.2em] text-black transition hover:brightness-110 disabled:opacity-50">{joining ? 'Joining…' : 'Join room'}</button>
          </form>
        </div>,
        document.body,
      )}
    </nav>
  );
}
