import { useState } from "react";
import { FiRotateCcw, FiTrash2 } from "react-icons/fi";

import { TextButton } from "@ui/Buttons/TextButton";
import { PlayerName } from "@ui/PlayerName";

import {
  MIN_PLAYERS,
  SLOTS,
  type Slot,
  type Tournament,
  getLatestResult,
  getRoundName,
  groupByRound,
} from "@common/utils/bracket";

import type { SendChange } from "../TournamentsClient";
import { MatchCard } from "./MatchCard";

interface Props {
  tournament: Tournament;
  busy: boolean;
  sendChange: SendChange;
  onDelete: () => void;
}

// Viiva ottelusta seuraavan kierroksen otteluun
const Connector = ({ isUpper }: { isUpper: boolean }) => (
  <span
    aria-hidden="true"
    className={`absolute left-full w-6 border-r-2 border-neutral-500 ${
      isUpper
        ? "bottom-0 top-1/2 rounded-tr-lg border-t-2"
        : "bottom-1/2 top-0 rounded-br-lg border-b-2"
    }`}
  />
);

export const BracketView = ({
  tournament,
  busy,
  sendChange,
  onDelete,
}: Props) => {
  const { id, name, status, matches } = tournament;
  const rounds = groupByRound(matches);
  const champion = rounds.at(-1)?.[0]?.winner;
  const [openSlot, setOpenSlot] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<
    "start" | "delete" | "undo" | null
  >(null);
  const latestResult = getLatestResult(matches);
  const canDelete = status !== "complete" && !latestResult;

  const slots = (rounds[0] ?? []).flatMap((match) =>
    SLOTS.map((slot) => ({
      key: `${match.id}-${slot}`,
      playerId: match[slot],
    })),
  );
  const playerIds = slots.flatMap(({ playerId }) => playerId ?? []);
  const emptyCount = slots.length - playerIds.length;

  const setSlot = async (
    matchId: number,
    slot: Slot,
    playerId: number | null,
  ) => {
    const saved = await sendChange(`/${id}/match/${matchId}`, "PUT", {
      slot,
      playerId,
    });
    if (!saved) return;
    if (playerId === null) {
      setOpenSlot(null);
      return;
    }
    // Jatketaan suoraan seuraavaan tyhjään paikkaan
    const index = slots.findIndex(({ key }) => key === `${matchId}-${slot}`);
    const next = [...slots.slice(index + 1), ...slots.slice(0, index)].find(
      (other) => other.playerId === null,
    );
    setOpenSlot(next?.key ?? null);
  };

  return (
    <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
      <div className="flex min-h-24 flex-wrap items-center justify-between gap-4 px-12 pt-6">
        <h2 className="text-3xl font-semibold">{name}</h2>
        {confirming === null && (
          <div className="flex items-center gap-4">
            {status === "setup" && (
              <>
                <span className="text-lg tabular-nums text-neutral-200">
                  {playerIds.length}/{slots.length} pelaajaa
                </span>
                <TextButton
                  buttonType="button"
                  disabled={busy || playerIds.length < MIN_PLAYERS}
                  intent="primary"
                  onClick={() => setConfirming("start")}
                  text="Aloita turnaus"
                  type="button"
                />
              </>
            )}
            {latestResult && status !== "setup" && (
              <button
                className="flex items-center gap-2 rounded-md px-3 py-2 font-medium text-neutral-200 outline-none hover:bg-neutral-700 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-400 disabled:opacity-60"
                disabled={busy}
                onClick={() => setConfirming("undo")}
                type="button"
              >
                <FiRotateCcw aria-hidden="true" /> Peru viimeisin tulos
              </button>
            )}
            {canDelete && (
              <button
                aria-label="Poista bräketti"
                className="rounded-md p-3 text-neutral-300 outline-none hover:bg-neutral-700 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-400"
                onClick={() => setConfirming("delete")}
                title="Poista bräketti"
                type="button"
              >
                <FiTrash2 className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        {confirming !== null && (
          <div className="flex items-center gap-4">
            <span className="text-lg">
              {confirming === "delete" && "Poistetaanko bräketti?"}
              {confirming === "undo" &&
                `Perutaanko ottelu ${latestResult?.playerOne?.firstName} – ${latestResult?.playerTwo?.firstName}? Myös sen 9-ball-peli poistetaan.`}
              {confirming === "start" &&
                (emptyCount > 0
                  ? `Tyhjiä paikkoja on ${emptyCount}. Niiden vastustajat pääsevät suoraan jatkoon.`
                  : "Paikkoja ei voi enää muuttaa aloituksen jälkeen.")}
            </span>
            <TextButton
              buttonType="button"
              disabled={busy}
              intent={confirming === "start" ? "primary" : "destructive"}
              onClick={async () => {
                if (confirming === "delete") onDelete();
                else if (confirming === "start")
                  await sendChange(`/${id}/start`, "POST");
                else if (latestResult)
                  await sendChange(`/${id}/match/${latestResult.id}`, "DELETE");
                setConfirming(null);
              }}
              text={
                { delete: "Poista", start: "Aloita", undo: "Peru tulos" }[
                  confirming
                ]
              }
              type="button"
            />
            <button
              className="rounded-md px-3 py-2 font-medium outline-none hover:bg-neutral-700 focus-visible:ring-2 focus-visible:ring-sky-400"
              onClick={() => setConfirming(null)}
              type="button"
            >
              {confirming === "undo" ? "Älä peru" : "Peru"}
            </button>
          </div>
        )}
      </div>
      <div
        className={`overflow-auto px-12 pt-4 ${
          // Tilaa alimman paikan hakutuloksille
          status === "setup" ? "pb-72" : "pb-12"
        }`}
      >
        <div className="flex min-h-full w-max gap-12">
          {rounds.map((round, roundIndex) => (
            <div className="flex w-[17rem] flex-col" key={round[0]?.round}>
              <h3 className="pb-3 text-lg font-semibold text-neutral-200">
                {getRoundName(roundIndex + 1, rounds.length)}
              </h3>
              {round.map((match) => (
                <div
                  className="relative flex flex-1 items-center py-2"
                  key={match.id}
                >
                  {roundIndex > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-full top-1/2 w-6 -translate-y-1/2 border-t-2 border-neutral-500"
                    />
                  )}
                  <MatchCard
                    busy={busy}
                    match={match}
                    onRecord={(winnerId) =>
                      sendChange(`/${id}/match/${match.id}`, "POST", {
                        winnerId,
                      })
                    }
                    onSetSlot={(slot, playerId) =>
                      setSlot(match.id, slot, playerId)
                    }
                    openSlot={openSlot}
                    playerIds={playerIds}
                    setOpenSlot={setOpenSlot}
                    status={status}
                  />
                  {roundIndex < rounds.length - 1 && (
                    <Connector isUpper={match.matchNumber % 2 === 0} />
                  )}
                </div>
              ))}
            </div>
          ))}
          {champion && (
            <div className="flex w-56 flex-col">
              <h3 className="pb-3 text-lg font-semibold text-neutral-200">
                Voittaja
              </h3>
              <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center text-2xl font-bold">
                <img
                  alt=""
                  className="h-32 w-32 motion-reduce:hidden"
                  src="/emojis/trophy.webp"
                />
                <PlayerName
                  animate="always"
                  player={champion}
                  showEmoji={false}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
