import { getTournaments } from "@server/db/tournaments";

import { TournamentsClient } from "./TournamentsClient";

export default async function TournamentsPage() {
  return <TournamentsClient initialTournaments={await getTournaments()} />;
}

export const dynamic = "force-dynamic";
