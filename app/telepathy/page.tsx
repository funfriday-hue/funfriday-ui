import type { Metadata } from "next";
import WavelengthLanding from "@/components/WavelengthLanding";

export const metadata: Metadata = {
  title: "Telepathy Team Game Online",
  description:
    "Play Telepathy online with two teams. Create a private room, share the code, give clues and guide the dial toward a hidden target.",
  keywords: [
    "Telepathy game online",
    "team guessing game",
    "board game with friends",
    "multiplayer party game",
  ],
  alternates: { canonical: "/telepathy" },
};

export default function TelepathyPage() {
  return <WavelengthLanding />;
}
