import type { Metadata } from "next";
import Game from "./Game";
import "./game.css";

export const metadata: Metadata = {
  title: "Monster Mash vs Custodes · Hammer and Anvil",
  description:
    "Deployment, threat ranges, scoring and profiles for Take and Hold against Purge the Foe on Layout A.",
};
export default function Page() {
  return <Game />;
}
