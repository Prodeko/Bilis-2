import { TournamentsClient } from "./TournamentsClient";
import { PlayerModel, TournamentMatchModel, TournamentModel } from "@server/models";

export default async function TournamentsPage() {
  const [players, tournaments] = await Promise.all([
    PlayerModel.findAll({ order: [["lastName", "ASC"], ["firstName", "ASC"]] }),
    TournamentModel.findAll({ order: [["createdAt", "DESC"]], include: [{ model: TournamentMatchModel, as: "matches", include: [{ model: PlayerModel, as: "playerOne" }, { model: PlayerModel, as: "playerTwo" }, { model: PlayerModel, as: "winner" }] }] }),
  ]);
  return <div className="h-screen overflow-y-auto"><h1 className="bg-neutral-900 p-8 text-4xl font-bold text-white">Vesiviikon turnausbräketti</h1><TournamentsClient players={players.map((player) => player.toJSON())} initialTournaments={tournaments.map((tournament) => tournament.toJSON())} /></div>;
}

export const dynamic = "force-dynamic";
