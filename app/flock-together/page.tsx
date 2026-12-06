import type { Metadata } from "next";
import FlockTogetherLanding from "@/components/FlockTogetherLanding";
export const metadata: Metadata = { title: "Think Like Flock | Herd Mentality Style Party Game", description: "Think Like Flock is a live herd-mentality-style party game where the common answer earns White Sheep." };
export default function Page() { return <FlockTogetherLanding/>; }
