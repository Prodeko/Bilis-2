import { redirect } from "next/navigation";

// Pelaajahaku on sivupalkissa, joten vanha hakusivu ohjaa etusivulle
export default function PlayerPage() {
  redirect("/");
}
