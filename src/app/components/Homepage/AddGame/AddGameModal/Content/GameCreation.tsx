import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import type { AddedGameResponse } from "@common/types";
import useSeasonalMode from "@hooks/useSeasonalMode";
import {
  addToRecentPlayers,
  setPlayerId,
  setUndertable,
  useModalState,
} from "@state/Modal";
import { removeFromQueue, useQueueState } from "@state/Queue";

interface Props {
  onClose: () => void;
  gameType: "8ball" | "9ball";
}

export const GameCreation = ({ onClose, gameType }: Props) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // Estää toisen klikkauksen jo ennen kuin nappi ehtii piirtyä lukittuna
  const isSaving = useRef(false);
  const [error, setError] = useState("");
  const { seasonal } = useSeasonalMode();
  const [{ game, refs }, dispatchModal] = useModalState();
  const [_, dispatchQueue] = useQueueState();

  const isActive = Boolean(game.winnerId && game.loserId);
  const onSubmit = async () => {
    if (game.winnerId === game.loserId) {
      console.warn("Winner and loser cannot be same");
      return;
    }

    if (isSaving.current) return;
    isSaving.current = true;
    setBusy(true);
    setError("");
    let data: AddedGameResponse;
    try {
      const res = await fetch("/api/game", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...game, gameType }),
      });
      if (!res.ok) throw new Error(`Adding the game failed: ${res.status}`);
      data = (await res.json()) as AddedGameResponse;
    } catch (error) {
      console.error(error);
      setError("Saving failed. Check the game list before trying again.");
      setBusy(false);
      isSaving.current = false;
      router.refresh();
      return;
    }
    dispatchModal(
      addToRecentPlayers([
        {
          ...data.loser,
          elo:
            gameType === "9ball"
              ? seasonal
                ? data.loser.nineBallSeasonElo ?? 400
                : data.loser.nineBallElo ?? 400
              : seasonal
                ? data.loser.seasonElo ?? 400
                : data.loser.elo,
          ...(gameType === "9ball"
            ? {
                seasonElo: data.loser.nineBallSeasonElo,
                latestSeasonId: data.loser.nineBallLatestSeasonId,
              }
            : {}),
        },
        {
          ...data.winner,
          elo:
            gameType === "9ball"
              ? seasonal
                ? data.winner.nineBallSeasonElo ?? 400
                : data.winner.nineBallElo ?? 400
              : seasonal
                ? data.winner.seasonElo ?? 400
                : data.winner.elo,
          ...(gameType === "9ball"
            ? {
                seasonElo: data.winner.nineBallSeasonElo,
                latestSeasonId: data.winner.nineBallLatestSeasonId,
              }
            : {}),
        },
      ]),
    );
    dispatchModal(setPlayerId("winner", undefined));
    dispatchModal(setPlayerId("loser", undefined));
    dispatchModal(setUndertable(false));
    if (game.winnerId) dispatchQueue(removeFromQueue(game.winnerId));
    if (game.loserId) dispatchQueue(removeFromQueue(game.loserId));
    router.refresh();
    onClose();
    document?.getElementById("home-layout")?.focus(); // focus on the root element so pressing enter adds a new game
  };
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-8">
      <button
        className="h-16 w-1/2 cursor-pointer rounded-lg border-none bg-primary-600 text-2xl font-semibold text-white transition-all duration-200 hover:bg-primary-700 active:bg-primary-800 disabled:cursor-not-allowed disabled:bg-primary-200"
        disabled={!isActive || busy}
        onClick={onSubmit}
        type="button"
        ref={refs?.addGame}
      >
        Add Game
      </button>
      <div className="flex gap-4">
        <input
          className="h-8 w-8 cursor-pointer"
          id="checkbox"
          type="checkbox"
          checked={game.underTable ?? false}
          onChange={(v) => dispatchModal(setUndertable(v.target.checked))}
        />
        <label
          className="cursor-pointer text-2xl font-semibold text-white"
          htmlFor="checkbox"
        >
          Undertable
        </label>
      </div>
      {error && (
        <p className="text-center text-lg text-red-200" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
