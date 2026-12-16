import { useRouter } from "next/navigation";
import { useState } from "react";

import { ModalBlur } from "@ui/ModalBlur";

import type { RecentGame } from "@common/types";

interface Props {
  latestGame: RecentGame;
  closeModal: () => void;
}

export const GameDeletionModal = ({ latestGame, closeModal }: Props) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Se peli, jonka poistamista kysyttiin, vaikka lista päivittyisi taustalla
  const [game] = useState(latestGame);

  const handleRemove = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/game?gameType=${game.gameType ?? "8ball"}&id=${game.id}`,
        { method: "DELETE" },
      );
      router.refresh();
      if (res.ok) return closeModal();
      setError(
        res.status === 409
          ? "The latest game has changed. Close this and check the list."
          : "Deleting the game failed. Try again.",
      );
    } catch {
      setError("No connection to the server. Try again.");
    }
    setBusy(false);
  };

  return (
    <ModalBlur>
      <div className="relative m-32 grid h-fit max-w-4xl grid-rows-[auto_minmax(0,_1fr)] overflow-hidden rounded-2xl bg-neutral-800 text-neutral-300">
        <header className="bg-primary-800 p-16 text-center text-5xl font-bold">
          Do you want to delete the last game?
        </header>
        {error && (
          <p
            className="px-16 pt-8 text-center text-xl text-red-200"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 justify-center gap-x-16 p-16">
          <button
            className="h-fit cursor-pointer rounded-lg border-none bg-danger-600 p-4 text-xl font-semibold text-white transition-all duration-300 hover:bg-danger-500 focus:bg-danger-500 focus:outline-none focus:ring-2 focus:ring-danger-500 focus:ring-opacity-50 active:bg-danger-400 disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            autoFocus
            disabled={busy}
            onClick={handleRemove}
          >
            Delete Game
          </button>
          <button
            className="h-fit cursor-pointer rounded-lg border-none bg-primary-600 p-4 text-xl font-semibold text-white transition-all duration-300 hover:bg-primary-500 focus:bg-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-50 active:bg-primary-400"
            type="button"
            onClick={closeModal}
          >
            Cancel
          </button>
        </div>
      </div>
    </ModalBlur>
  );
};
