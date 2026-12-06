"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Cookies from "js-cookie";
import { motion, AnimatePresence } from "framer-motion";
import { X, Users, Trophy, Target, BookOpen, CircleHelp } from "lucide-react";

const BRAIN_ARCADE_GAMES = [
  {
    id: "wordle",
    name: "Wordle Rush",
    icon: "⌨️",
    route: "/wordle-quiz",
    detail:
      "A high-stakes multiplayer race to decode the secret 5-letter word.",
    active: true,
    instructions: {
      howToPlay:
        "Guess the hidden 5-letter word within 12 attempts per word. Letters change color to guide you: Green means correct letter in the right spot, Yellow means correct letter in the wrong spot, and Gray means the letter is not in the word at all. The match ends when you successfully complete all phases, run out of tries on a single word, or have the countdown clock hit zero.",
      multiplayer:
        "Everyone in the lobby simultaneously solves the exact same sequence of words. You can monitor your opponents' active progress, cleared totals, and current attempts in real-time, though their exact letter selections remain hidden.",
      scoring:
        "Players are ranked primarily by the number of words successfully cleared. In standard matching modes, ties are broken by the total attempts taken and the time elapsed. When playing in dedicated Timer / Time Attack configurations, the individual phase times are entirely omitted from the final standings.",
    },
  },
  {
    id: "sudoku",
    name: "Sudoku",
    icon: "🔢",
    route: "/sudoku-quiz",
    detail: "Race against time and friends to solve the ultimate logic puzzle.",
    active: true,
    instructions: {
      howToPlay:
        "Fill the 9x9 grid so that every row, column, and 3x3 box contains all digits from 1 to 9 without repetition.",
      multiplayer:
        "All players start with the same board. Your 'Accuracy' (Progress %) is updated live for everyone to see.",
      scoring:
        "The first person to reach 100% accuracy wins. If you 'Give Up', your final progress is locked based on your last synced board.",
    },
  },
  {
    id: "crossword",
    name: "Crossword",
    icon: "✏️",
    route: "/crossword-quiz",
    detail: "Solve a compact themed crossword alone or race your friends.",
    active: true,
    instructions: {
      howToPlay: "Choose a themed clue grid and fill every answer.",
      multiplayer: "Each player solves the same crossword on their own board.",
      scoring:
        "Progress is ranked first; completed boards are then ranked by time.",
    },
  },
  {
    id: "logic-grid",
    name: "Logic Grid",
    icon: "🧩",
    route: "/logic-grid-quiz",
    detail: "Use the clues to work out every person, place, and value in a deduction puzzle.",
    active: true,
    instructions: {
      howToPlay: "Read the clues, then choose one value in every column for each subject. A correct solution has one unique value for every row and category.",
      multiplayer: "Everyone in the room solves the same puzzle independently while progress updates live.",
      scoring: "Each correct value earns a point. Complete every value correctly to finish the puzzle.",
    },
  },
];

const QUIZ_CATEGORIES = [
  { id: "CRICKET", name: "Cricket", icon: "🏏" },
  { id: "FOOTBALL", name: "Football", icon: "⚽" },
  { id: "BOLLYWOOD", name: "Bollywood", icon: "🎬" },
  { id: "WWE", name: "WWE", icon: "🤼" },
  { id: "INDIA", name: "India", icon: "🇮🇳" },
  { id: "CHESS", name: "Chess", icon: "♟️" },
];

const QUIZ_CATEGORY_ROUTES: Record<string, string> = {
  CRICKET: "/cricket-quiz",
  FOOTBALL: "/football-quiz",
  BOLLYWOOD: "/bollywood-quiz",
  WWE: "/wwe-quiz",
  INDIA: "/india-quiz",
  CHESS: "/chess-quiz",
};

const QUIZ_ROYALE_GUIDE = {
  id: "quiz_royale_guide",
  name: "Quiz Royale",
  icon: "👑",
  detail: "Name unique answers before the clock or your strikes run out.",
  active: true,
  instructions: {
    howToPlay:
      "Choose a category, then the host selects 1, 2, or 3 questions, a timer, and a strike limit.\n\nQuiz Royale has three question types:\n• List — name as many distinct correct answers as you can.\n• Chronology — answer the next item for the hint shown, in the required order.\n• Ranked List — reveal the correct answer and value in its fixed rank.",
    multiplayer:
      "Quiz Royale has two multiplayer modes:\n• All Play — everyone can submit answers at the same time.\n• Round Robin — only one player answers at a time; turns rotate between active players.\n\nA wrong answer, pass, or timeout costs a strike. Reaching the limit eliminates a player only for the current question; everyone gets fresh strikes on the next question.",
    scoring:
      "Each accepted answer earns 1 point. Points carry across all selected questions. Final standings rank higher points first, then fewer strikes on the final question.",
  },
};

const WAVELENGTH_GUIDE = {
  id: "wavelength",
  name: "Telepathy",
  icon: "📡",
  route: "/telepathy",
  detail: "A team-versus-team spectrum game of clues, discussion, and instinct.",
  active: true,
  instructions: {
    howToPlay: "Split into two balanced teams. On each turn, the clue giver sees a hidden target on a spectrum and has 30 seconds to submit a clue of up to 50 characters. The other team has 75 seconds to discuss and place the dial.",
    multiplayer: "Telepathy is a room-code team game for 4–14 players. Join a team in the lobby, then take turns giving clues and making the final dial placement.",
    scoring: "The closer the dial lands to the hidden target, the more points the guessing team wins. The game ends when a team reaches 10 points or after 10 rounds.",
  },
};

const FLOCK_TOGETHER_GUIDE = {
  id: "flock_together",
  name: "Think Like Flock",
  icon: "🐑",
  route: "/flock-together",
  detail: "Answer privately, match the flock, and avoid the Black Sheep.",
  active: true,
  instructions: {
    howToPlay: "Everyone gets 45 seconds to answer the same question privately. The host reveals answers one at a time, then confirms who earns White Sheep.",
    multiplayer: "Think Like Flock needs 4–14 players in one live room. The host can resolve a round for up to 10 minutes and control transfers if the host disconnects.",
    scoring: "Match the largest group to earn a White Sheep. A Black Sheep holder cannot win. Reach 8 White Sheep without the Black Sheep to win.",
  },
};

export default function HomePage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showInfo, setShowInfo] = useState<
    null | (typeof BRAIN_ARCADE_GAMES)[0] | typeof QUIZ_ROYALE_GUIDE | typeof WAVELENGTH_GUIDE | typeof FLOCK_TOGETHER_GUIDE
  >(null);
  const [boardGuide, setBoardGuide] = useState<null | "telepathy-how" | "telepathy-rules" | "flock-how" | "flock-rules">(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedGame, setSelectedGame] = useState<string>("wordle");
  const [selectedQuizCategory, setSelectedQuizCategory] =
    useState<string>("CRICKET");

  useEffect(() => {
    const syncName = () => setName(Cookies.get("playerName") ?? "");
    syncName();
    window.addEventListener("funfriday-auth-updated", syncName);
    return () => window.removeEventListener("funfriday-auth-updated", syncName);
  }, []);

  useEffect(() => {
    const openJoin = () => triggerJoinFlow();
    window.addEventListener("funfriday-open-join", openJoin);
    if (new URLSearchParams(window.location.search).get("join") === "1") openJoin();
    return () => window.removeEventListener("funfriday-open-join", openJoin);
  }, []);

  const triggerJoinFlow = () => {
    setSelectedGame("quiz_royale");
    setIsJoining(true);
    setRoomInput("");
    setShowModal(true);
  };

  const triggerQuizCategory = (category: string) => {
    router.push(QUIZ_CATEGORY_ROUTES[category] ?? "/");
  };

  const handleLaunch = async (
    type: "START" | "JOIN",
    launchOptions: {
      gameId?: string;
      quizCategory?: string;
      quickQuiz?: boolean;
    } = {},
  ) => {
    if (!name.trim()) {
      alert("Identification required.");
      return;
    }

    const gameId = launchOptions.gameId ?? selectedGame;
    const quizCategory = launchOptions.quizCategory ?? selectedQuizCategory;
    const quickQuiz = launchOptions.quickQuiz ?? false;

    Cookies.set("playerName", name.trim(), { expires: 1, path: "/" });
    setIsLoading(true);

    try {
      // DYNAMIC ENDPOINT RESOLUTION: Resolves to relative path in production, bypassing absolute localhost errors
      const isProduction =
        typeof window !== "undefined" &&
        window.location.hostname !== "localhost";
      const baseApiUrl = isProduction ? "/api" : "http://localhost:8080/api";

      const endpoint =
        type === "START"
          ? `${baseApiUrl}/rooms/create`
          : `${baseApiUrl}/rooms/join/${roomInput.trim().toUpperCase()}`;

      const payload =
        type === "START"
          ? {
              type: gameId.toUpperCase(),
              host: name.trim(),
              ...(gameId === "quiz_royale" ? { gameMode: quizCategory } : {}),
            }
          : { playerName: name.trim() };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "Request failed");
      }

      const roomData = await response.json();
      sessionStorage.setItem("funfriday-room-admission", roomData.roomId);
      router.push(`/room/${roomData.roomId}${quickQuiz ? "?quick=1" : ""}`);
    } catch (err: any) {
      console.error(err);
      alert(
        err.message || "Server Error: Ensure backend daemon is operational.",
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-white flex flex-col font-sans overflow-x-hidden">
      {/* HEADER */}
      <header className="px-6 pb-5 pt-24 text-center sm:pt-28">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-2 text-5xl font-black italic tracking-tighter text-white sm:text-7xl"
        >
          FUN<span className="text-cyan-500">FRIDAY</span>
        </motion.h1>
        <p className="mx-auto max-w-xl text-sm text-zinc-400 sm:text-base">
          Jump into a quick solo challenge or create a multiplayer room for your
          crew.
        </p>
      </header>

      {/* PLAY SECTIONS */}
      <main className="flex-grow flex flex-col items-center px-6 pb-20">
        <section className="w-full max-w-7xl">
          <div className="text-center">
            <h2 className="text-3xl font-black uppercase leading-none text-cyan-300 sm:text-4xl">
              Quiz Royale
            </h2>
            <p className="mt-3 text-sm text-zinc-400">
              Choose a category, then play a quick solo quiz or create a room
              for friends.
            </p>
            <div className="mt-3 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setShowInfo(QUIZ_ROYALE_GUIDE)}
                className="text-[10px] font-black uppercase tracking-widest text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-white"
              >
                How to play
              </button>
            </div>
          </div>
          <div className="mx-auto mt-5 grid w-full max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-6">
            {QUIZ_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => triggerQuizCategory(category.id)}
                className="group rounded-2xl border border-cyan-400/25 bg-cyan-400/[0.06] px-2 py-5 text-center transition-all hover:-translate-y-1 hover:border-cyan-300 hover:bg-cyan-400/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 sm:py-7"
                aria-label={`Choose ${category.name} quiz`}
              >
                <span className="block text-2xl sm:text-3xl">
                  {category.icon}
                </span>
                <span className="mt-3 block text-[9px] font-black uppercase tracking-tight text-zinc-200 group-hover:text-cyan-200 sm:text-xs">
                  {category.name}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* BOARD GAMES */}
        <section className="mt-12 w-full max-w-7xl border-t border-white/10 pt-10">
          <div className="mb-7 text-center">
            <h2 className="text-4xl font-black uppercase tracking-tight text-amber-100 sm:text-5xl">Board Games</h2>
          </div>
          <div className="mx-auto grid w-full max-w-5xl grid-cols-1 justify-items-center gap-5 sm:grid-cols-2 md:grid-cols-4">
            <div className="group relative h-48 w-full max-w-52 rounded-[2rem] border border-white/10 bg-zinc-900 p-4 text-center transition-all hover:-translate-y-1 hover:border-cyan-400/60 hover:bg-cyan-400/10 sm:h-52">
              <Link href="/telepathy" aria-label="Open Telepathy" className="absolute inset-0 rounded-[2rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200" />
              <div className="pointer-events-none flex w-full flex-col items-center"><span className="block text-3xl">📡</span><h3 className="mt-4 text-lg font-black uppercase tracking-wide">Telepathy</h3></div>
              <div className="relative z-10 mt-4 flex justify-center"><button type="button" onClick={() => setBoardGuide("telepathy-how")} className="text-[10px] font-black uppercase tracking-widest text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-white">How to play</button></div>
            </div>
            <div className="group relative h-48 w-full max-w-52 rounded-[2rem] border border-white/10 bg-zinc-900 p-4 text-center transition-all hover:-translate-y-1 hover:border-amber-300/60 hover:bg-amber-300/10 sm:h-52">
              <Link href="/flock-together" aria-label="Open Think Like Flock" className="absolute inset-0 rounded-[2rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200" />
              <div className="pointer-events-none flex w-full flex-col items-center"><span className="block text-3xl">🐑</span><h3 className="mt-4 text-lg font-black uppercase tracking-wide">Think Like Flock</h3></div>
              <div className="relative z-10 mt-4 flex justify-center"><button type="button" onClick={() => setBoardGuide("flock-how")} className="text-[10px] font-black uppercase tracking-widest text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-white">How to play</button></div>
            </div>
          </div>
        </section>

        {/* MIND GAMES */}
        <section className="mt-12 w-full max-w-7xl border-t border-white/10 pt-10">
          <div className="mb-7 text-center">
            <h2 className="text-4xl font-black uppercase tracking-tight text-fuchsia-300 sm:text-5xl">Mind Games</h2>
          </div>
          <div className="mx-auto grid w-full max-w-5xl grid-cols-2 justify-items-center gap-5 md:grid-cols-4">
            {BRAIN_ARCADE_GAMES.map((game) => (
              <div
                key={game.id}
                className="group relative h-48 w-full max-w-52 rounded-[2rem] border border-white/10 bg-zinc-900 p-4 text-center transition-all hover:-translate-y-1 hover:border-cyan-400/60 hover:bg-cyan-400/10 sm:h-52"
              >
                <Link
                  href={game.route}
                  aria-label={`Open ${game.name}`}
                  className="absolute inset-0 rounded-[2rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                />
                <div className="pointer-events-none flex w-full flex-col items-center">
                  <span className="block text-3xl">{game.icon}</span>
                  <h3 className="mt-4 text-lg font-black uppercase tracking-wide">
                    {game.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInfo(game)}
                  className="relative z-10 mt-4 text-[10px] font-black uppercase tracking-widest text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-white"
                >
                  How to play
                </button>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="funfriday-games-heading"
          className="mx-auto mt-16 w-full max-w-4xl border-t border-white/10 pt-10 text-center"
        >
          <p className="text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">
            Play online, your way
          </p>
          <h2
            id="funfriday-games-heading"
            className="mt-3 text-2xl font-black uppercase sm:text-3xl"
          >
            Online quizzes, puzzles and board games for every mood
          </h2>
          <div className="mt-5 space-y-3 text-sm leading-7 text-zinc-400 sm:text-base">
            <p>
              FunFriday is a free place to play online quizzes, themed crossword puzzles, Sudoku, Wordle Rush, Logic Grid challenges and Telepathy. Start a solo game when you want a quick brain break, or invite friends to a private multiplayer room.
            </p>
            <p>
              Explore <Link href="/crossword-quiz" className="text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-white">crossword puzzles</Link> for clue-based challenges, or try <Link href="/logic-grid" className="text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-white">Logic Grid puzzles</Link> for a deeper deduction game.
            </p>
            <p>
              Want a group challenge? Play <Link href="/telepathy" className="text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-white">Telepathy</Link>, the room-code board game where teams give clever clues and guide a dial toward a hidden target.
            </p>
          </div>
        </section>
      </main>

      {/* INSTRUCTION MODAL */}
      <AnimatePresence>
        {showInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-xl p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="relative max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-[3rem] border border-zinc-800 bg-zinc-950 p-8 shadow-2xl md:p-12"
            >
              <button
                onClick={() => setShowInfo(null)}
                className="absolute top-8 right-8 text-zinc-500 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>

              <div className="mb-8">
                <span className="text-cyan-500 font-mono text-[10px] uppercase tracking-[0.4em]">
                  {showInfo.id === "quick_quiz_guide"
                    ? "Solo Challenge"
                    : "Multiplayer Protocol"}
                </span>
                <h2 className="text-4xl font-black italic tracking-tighter uppercase text-white mt-2">
                  {showInfo.name} Guide
                </h2>
              </div>

              <div className="grid gap-6">
                <div className="flex gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <Target className="text-cyan-500 shrink-0" />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-white mb-1">
                      How to Play
                    </h4>
                    <p className="whitespace-pre-line text-zinc-400 text-sm leading-relaxed">
                      {showInfo.instructions.howToPlay}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <Users className="text-purple-500 shrink-0" />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-white mb-1">
                      {showInfo.id === "quick_quiz_guide"
                        ? "Game Format"
                        : "Multiplayer Mechanics"}
                    </h4>
                    <p className="whitespace-pre-line text-zinc-400 text-sm leading-relaxed">
                      {showInfo.instructions.multiplayer}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <Trophy className="text-amber-500 shrink-0" />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-white mb-1">
                      Result Calculation
                    </h4>
                    <p className="text-zinc-400 text-sm leading-relaxed">
                      {showInfo.instructions.scoring}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowInfo(null)}
                className="mt-10 w-full py-4 bg-white text-black font-black rounded-xl uppercase text-xs tracking-widest hover:bg-cyan-500 transition-colors"
              >
                Acknowledged
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* IDENTITY & JOIN MODAL */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-zinc-900 border border-white/10 p-10 rounded-[3rem] w-full max-w-md shadow-2xl relative"
            >
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-6 right-6 text-zinc-500 hover:text-white font-mono disabled:opacity-50"
                disabled={isLoading}
              >
                [X]
              </button>

              <div className="mb-6 flex min-h-10 items-center gap-3 pr-8">
                <h2 className="flex-1 text-left font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">
                  {isJoining
                    ? "Join a room"
                    : selectedGame === "quiz_royale"
                      ? `Quiz Royale · ${selectedQuizCategory}`
                      : `Identity Verification: ${selectedGame.toUpperCase()}`}
                </h2>
                {selectedGame === "quiz_royale" && !isJoining && (
                  <button
                    type="button"
                    onClick={() => setIsJoining(true)}
                    disabled={isLoading}
                    className="shrink-0 rounded-xl border border-fuchsia-300/50 px-3 py-2 text-[9px] font-black uppercase tracking-wide text-fuchsia-200 transition-colors hover:bg-fuchsia-400/15 hover:text-white disabled:opacity-50"
                  >
                    Join with code
                  </button>
                )}
              </div>

              <div className="space-y-6">
                <input
                  type="text"
                  placeholder="USERNAME"
                  value={name}
                  disabled={isLoading}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-black border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-cyan-500 font-bold text-center"
                />

                {isJoining && (
                  <input
                    type="text"
                    placeholder="ROOM CODE"
                    value={roomInput}
                    disabled={isLoading}
                    onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                    className="w-full bg-black border border-white/5 rounded-2xl px-6 py-4 text-cyan-400 focus:outline-none focus:border-cyan-500 font-black text-center tracking-[0.5em]"
                  />
                )}

                {isJoining ? (
                  <button
                    onClick={() => handleLaunch("JOIN")}
                    disabled={isLoading || !roomInput.trim()}
                    className="w-full py-4 bg-white text-black font-black rounded-2xl hover:bg-cyan-500 transition-all uppercase tracking-widest text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isLoading ? "SYNCHRONIZING..." : "Start Game"}
                  </button>
                ) : selectedGame === "quiz_royale" ? (
                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        handleLaunch("START", {
                          gameId: "quiz_royale",
                          quizCategory: selectedQuizCategory,
                          quickQuiz: true,
                        })
                      }
                      disabled={isLoading || !name.trim()}
                      className="w-full rounded-xl bg-cyan-400 py-4 text-sm font-black uppercase tracking-widest text-black transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Start Quick Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleLaunch("START", {
                          gameId: "quiz_royale",
                          quizCategory: selectedQuizCategory,
                          quickQuiz: false,
                        })
                      }
                      disabled={isLoading || !name.trim()}
                      className="w-full rounded-xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black transition-colors hover:bg-fuchsia-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Create Multiplayer Room
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleLaunch("START")}
                    disabled={isLoading || !name.trim()}
                    className="w-full py-4 bg-white text-black font-black rounded-2xl hover:bg-cyan-500 transition-all uppercase tracking-widest text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isLoading ? "SYNCHRONIZING..." : "Create New Room"}
                  </button>
                )}

                {!isLoading && (
                  <button
                    onClick={() => setIsJoining(false)}
                    className={`${isJoining ? "w-full" : "hidden"} text-zinc-500 text-[10px] font-black uppercase tracking-widest hover:text-white transition-colors`}
                  >
                    {selectedGame === "quiz_royale"
                      ? "Back to category choices"
                      : "Back to create room"}
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer
        aria-label="FunFriday site footer"
        className="border-t border-white/10 bg-black/80 px-6 py-12"
      >
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
            <section>
              <h2 className="text-xl font-black italic tracking-tighter text-white">
                FUN<span className="text-cyan-400">FRIDAY</span>
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-6 text-zinc-400">
                Free online quizzes and brain games for solo play or private multiplayer rooms. No download required—choose a game, share a code, and play together.
              </p>
            </section>

            <nav aria-label="Quiz categories">
              <h3 className="text-xs font-black uppercase tracking-[.18em] text-cyan-300">
                Quiz categories
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-zinc-400">
                {[
                  ["Cricket Quiz", "/cricket-quiz"],
                  ["Football Quiz", "/football-quiz"],
                  ["Bollywood Quiz", "/bollywood-quiz"],
                  ["Chess Quiz", "/chess-quiz"],
                ].map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="transition-colors hover:text-cyan-200">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Brain games">
              <h3 className="text-xs font-black uppercase tracking-[.18em] text-fuchsia-300">
                Brain games
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-zinc-400">
                {[
                  ["Wordle Rush", "/wordle-quiz"],
                  ["Sudoku", "/sudoku-quiz"],
                  ["Crossword", "/crossword-quiz"],
                  ["Logic Grid", "/logic-grid"],
                ].map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="transition-colors hover:text-cyan-200">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Board games">
              <h3 className="text-xs font-black uppercase tracking-[.18em] text-amber-200">Board games</h3>
              <ul className="mt-4 space-y-2 text-sm text-zinc-400"><li><Link href="/telepathy" className="transition-colors hover:text-cyan-200">Telepathy</Link></li><li><Link href="/flock-together" className="transition-colors hover:text-cyan-200">Think Like Flock</Link></li></ul>
            </nav>

            <section>
              <h3 className="text-xs font-black uppercase tracking-[.18em] text-white">
                FunFriday
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-zinc-400">
                <li><Link href="/mission" className="transition-colors hover:text-cyan-200">Our mission</Link></li>
                <li><a href="mailto:shriaman93@gmail.com" className="transition-colors hover:text-cyan-200">Contact us</a></li>
                <li>
                  <a
                    href="https://www.paypal.com/ncp/payment/U7SZJUURVL4Q6"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-cyan-200"
                  >
                    Support FunFriday
                  </a>
                </li>
              </ul>
            </section>
          </div>

          <div className="flex flex-col gap-2 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 FunFriday. All rights reserved.</p>
            <p>Built for a quick challenge or a great game night.</p>
          </div>
        </div>
      </footer>

      <BoardGuideModal kind={boardGuide} onClose={() => setBoardGuide(null)} />
      <style jsx global>{`
        .perspective-1000 {
          perspective: 1000px;
        }
        .preserve-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
      `}</style>
    </div>
  );
}

function BoardGuideModal({ kind, onClose }: { kind: "telepathy-how" | "telepathy-rules" | "flock-how" | "flock-rules" | null; onClose: () => void }) {
  const flock = kind?.startsWith("flock") ?? false;
  const rules = kind?.endsWith("rules") ?? false;
  const name = flock ? "Think Like Flock" : "Telepathy";
  const icon = rules ? <BookOpen size={15}/> : <CircleHelp size={15}/>;
  const how = flock ? ["Write privately. Everyone submits one answer within 45 seconds.", "Reveal the flock. The host chooses player circles and reveals answers one at a time.", "Match the crowd. A single largest matching group earns White Sheep; a sole unmatched answer can receive Black Sheep.", "Reach eight. Collect eight White Sheep without holding Black Sheep. Keep playing if the lead is tied."] : ["Join a balanced team. Both teams need at least two players.", "Give one clue. The active clue giver sees a hidden point and submits a short clue.", "Read the room. Their teammates discuss the clue and place the shared dial.", "Score and alternate. Landing nearer the target earns more points; first to 10 wins."];
  const ruleRows = flock ? [["Set up", "Four to fourteen players answer every question."], ["White Sheep", "Only one most-common answer group earns a White Sheep. Tied most-common answers earn nothing."], ["Black Sheep", "Only exactly one unmatched answer creates Black Sheep. Its holder keeps it until the host passes or removes it, and can still earn White Sheep."], ["Winning", "An eligible player needs eight White Sheep. When eligible leaders tie, continue until one player leads."], ["Host review", "The host reveals answers, awards sheep by drag and drop, and has a shared ten-minute reveal and review window."]] : [["Set up", "Four to fourteen players form two balanced teams of at least two players each."], ["Clue phase", "The active clue giver sees the hidden target and has 30 seconds to submit one clue."], ["Guess phase", "The team has 75 seconds to discuss and place its shared dial."], ["Points", "The centre scores 4 points, then adjacent bands score 3 and 2. A miss scores 0."], ["Winning", "The first team to 10 points wins; otherwise, the leader after 10 rounds wins."]];
  return <AnimatePresence>{kind && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose} className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"><motion.section initial={{ opacity: 0, y: 18, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ type: "spring", damping: 24 }} onMouseDown={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={`${name} ${rules ? "rule book" : "how to play"}`} className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/15 bg-[#101015] p-6 shadow-2xl sm:p-8"><div className="flex items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">{icon}{name}</p><h2 className="mt-2 text-3xl font-black uppercase">{rules ? "Rule book" : "How to play"}</h2></div><button onClick={onClose} aria-label="Close" className="rounded-full border border-white/15 p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"><X size={18}/></button></div>{rules ? <div className="mt-7 space-y-5 text-sm leading-6 text-zinc-300">{ruleRows.map(([title, copy]) => <section key={title}><h3 className="font-black uppercase text-cyan-100">{title}</h3><p className="mt-1">{copy}</p></section>)}</div> : <ol className="mt-7 space-y-4 text-sm leading-6 text-zinc-300">{how.map((copy, index) => <li key={copy}><b className="text-white">{index + 1}. </b>{copy}</li>)}</ol>}</motion.section></motion.div>}</AnimatePresence>;
}
