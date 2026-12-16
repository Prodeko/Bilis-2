"use client";

import { useState } from "react";

type Player = { id: number; firstName: string; lastName: string; nickname?: string };
type Match = {
  id: number; round: number; matchNumber: number; playerOneId: number | null;
  playerTwoId: number | null; winnerId: number | null;
  playerOne?: Player; playerTwo?: Player; winner?: Player;
};
type Tournament = { id: number; name: string; status: string; matches: Match[] };

const name = (player?: Player | null) => player ? `${player.firstName} ${player.lastName}` : "Vapaa kierros";

export function TournamentsClient({ players, initialTournaments }: { players: Player[]; initialTournaments: Tournament[] }) {
  const [tournaments, setTournaments] = useState(initialTournaments);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [tournamentName, setTournamentName] = useState("Vesiviikon bilisturnaus");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const createTournament = async () => {
    setBusy(true); setError("");
    const response = await fetch("/api/tournament", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: tournamentName, playerIds: selectedIds }) });
    if (!response.ok) { const result = await response.json(); setError(result.error ?? "Turnauksen luonti epäonnistui."); setBusy(false); return; }
    const refreshed = await fetch("/api/tournament", { cache: "no-store" }).then((res) => res.json()) as Tournament[];
    setTournaments(refreshed); setSelectedIds([]); setBusy(false);
  };

  const recordWinner = async (tournament: Tournament, match: Match, winnerId: number) => {
    const response = await fetch(`/api/tournament/${tournament.id}/match/${match.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ winnerId }) });
    if (!response.ok) { const result = await response.json(); setError(result.error ?? "Ottelun tallennus epäonnistui."); return; }
    const refreshed = await fetch("/api/tournament", { cache: "no-store" }).then((res) => res.json()) as Tournament[];
    setTournaments(refreshed);
  };

  return <div className="space-y-8 p-10 text-neutral-100">
    <section className="rounded-2xl bg-neutral-800 p-8">
      <h2 className="mb-4 text-3xl font-semibold">Luo Vesiviikon turnaus</h2>
      <label className="mb-4 block text-lg">Turnauksen nimi<input className="mt-2 block w-full rounded-lg bg-neutral-700 p-3" value={tournamentName} onChange={(event) => setTournamentName(event.target.value)} /></label>
      <p className="mb-3">Valitse 2–32 pelaajaa. Valintajärjestys määrittää otteluparit.</p>
      <div className="grid max-h-64 grid-cols-2 gap-2 overflow-auto rounded-lg bg-neutral-900 p-4 md:grid-cols-4">
        {players.map((player) => <label key={player.id} className="flex items-center gap-2"><input type="checkbox" checked={selectedIds.includes(player.id)} onChange={(event) => setSelectedIds((ids) => event.target.checked ? [...ids, player.id] : ids.filter((id) => id !== player.id))} />{player.firstName} {player.lastName}</label>)}
      </div>
      <button className="mt-5 rounded-lg bg-primary-600 px-6 py-3 font-semibold disabled:opacity-50" disabled={busy || selectedIds.length < 2} onClick={createTournament}>{busy ? "Luodaan…" : "Luo single-elimination-bräketti"}</button>
      {error && <p role="alert" className="mt-3 text-red-300">{error}</p>}
    </section>
    {tournaments.map((tournament) => <section key={tournament.id} className="rounded-2xl bg-neutral-800 p-8">
      <div className="mb-6 flex items-baseline justify-between"><h2 className="text-3xl font-semibold">{tournament.name}</h2><span className="text-neutral-300">{tournament.status === "complete" ? "Päättynyt" : "Käynnissä"}</span></div>
      <div className="flex gap-6 overflow-x-auto pb-3">
        {[...new Set(tournament.matches.map((match) => match.round))].sort((a, b) => a - b).map((round) => <div key={round} className="min-w-64 space-y-3"><h3 className="font-semibold">{round === Math.max(...tournament.matches.map((match) => match.round)) ? "Finaali" : `Kierros ${round}`}</h3>
          {tournament.matches.filter((match) => match.round === round).map((match) => <div key={match.id} className="rounded-xl bg-neutral-900 p-4">
            <p className={match.winnerId === match.playerOneId ? "font-bold text-emerald-300" : ""}>{name(match.playerOne)}</p><p className={match.winnerId === match.playerTwoId ? "font-bold text-emerald-300" : ""}>{name(match.playerTwo)}</p>
            {!match.winnerId && match.playerOneId && match.playerTwoId && <div className="mt-3 flex flex-wrap gap-2"><button className="rounded bg-primary-700 px-3 py-1" onClick={() => recordWinner(tournament, match, match.playerOneId!)}>Voitti: {name(match.playerOne)}</button><button className="rounded bg-primary-700 px-3 py-1" onClick={() => recordWinner(tournament, match, match.playerTwoId!)}>Voitti: {name(match.playerTwo)}</button></div>}
            {match.winnerId && <p className="mt-2 text-sm text-neutral-400">Voittaja: {name(match.winner)}</p>}
          </div>)}
        </div>)}
      </div>
    </section>)}
  </div>;
}
