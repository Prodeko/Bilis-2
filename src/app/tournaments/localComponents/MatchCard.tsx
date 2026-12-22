import { useState } from "react";
import { FiCheck, FiPlus, FiX } from "react-icons/fi";

import { PlayerName } from "@ui/PlayerName";

import type { Player } from "@common/types";
import {
  SLOTS,
  type Slot,
  type TournamentMatch,
  type TournamentStatus,
  isReadyToPlay,
} from "@common/utils/bracket";

import { SlotPicker } from "./SlotPicker";

const ROW = "flex h-11 w-full items-center gap-2 px-4 text-left";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400";

interface Props {
  match: TournamentMatch;
  status: TournamentStatus;
  busy: boolean;
  playerIds: number[];
  openSlot: string | null;
  setOpenSlot: (key: string | null) => void;
  onSetSlot: (slot: Slot, playerId: number | null) => void;
  onRecord: (winnerId: number) => Promise<boolean>;
}

export const MatchCard = ({
  match,
  status,
  busy,
  playerIds,
  openSlot,
  setOpenSlot,
  onSetSlot,
  onRecord,
}: Props) => {
  const [candidate, setCandidate] = useState<Player | null>(null);
  const canFill = status === "setup" && match.round === 1;
  const isReady = status === "active" && isReadyToPlay(match);

  const renderSlot = (slot: Slot) => {
    const player = slot === "playerOneId" ? match.playerOne : match.playerTwo;
    const key = `${match.id}-${slot}`;

    if (canFill && openSlot === key)
      return (
        <SlotPicker
          busy={busy}
          excludedIds={playerIds}
          onClose={() => setOpenSlot(null)}
          onPick={(playerId) => onSetSlot(slot, playerId)}
        />
      );

    if (canFill && !player)
      return (
        <button
          className={`${ROW} ${FOCUS} text-neutral-400 hover:bg-neutral-700 hover:text-white`}
          onClick={() => setOpenSlot(key)}
          type="button"
        >
          <FiPlus aria-hidden="true" /> Lisää pelaaja
        </button>
      );

    if (!player) {
      const isWalkover =
        status !== "setup" && (match.round === 1 || match.winnerId !== null);
      return (
        <div className={`${ROW} text-neutral-500`}>
          {isWalkover && "Vapaakierros"}
        </div>
      );
    }

    const fullName = `${player.firstName} ${player.lastName}`;
    const label = (
      <span className="min-w-0 flex-1 truncate" title={fullName}>
        <PlayerName player={player} />
      </span>
    );

    if (canFill)
      return (
        <div className="group/slot flex">
          <button
            aria-label={`Vaihda ${fullName}`}
            className={`${ROW} ${FOCUS} min-w-0 hover:bg-neutral-700`}
            onClick={() => setOpenSlot(key)}
            type="button"
          >
            {label}
          </button>
          <button
            aria-label={`Poista ${fullName}`}
            className={`${FOCUS} px-3 text-neutral-400 opacity-0 hover:text-white focus-visible:opacity-100 group-hover/slot:opacity-100 [@media(hover:none)]:opacity-100`}
            disabled={busy}
            onClick={() => onSetSlot(slot, null)}
            type="button"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>
      );

    if (isReady)
      return (
        <button
          aria-label={`${fullName} voitti`}
          className={`${ROW} ${FOCUS} group/win hover:bg-primary-600`}
          onClick={() => setCandidate(player)}
          type="button"
        >
          {label}
          <span
            aria-hidden="true"
            className="text-sm font-semibold opacity-0 group-hover/win:opacity-100 group-focus-visible/win:opacity-100"
          >
            Voitti
          </span>
        </button>
      );

    const isWinner = match.winnerId === player.id;
    const isLoser = match.winnerId !== null && !isWinner;
    return (
      <div
        className={`${ROW} ${isWinner ? "font-semibold" : ""} ${isLoser ? "text-neutral-400" : ""}`}
      >
        {label}
        {isWinner && (
          <FiCheck aria-label="Voitti" className="shrink-0 text-emerald-400" />
        )}
      </div>
    );
  };

  return (
    <div
      className={`relative w-full rounded-xl bg-neutral-800 ring-1 ${
        isReady ? "ring-sky-400" : "ring-neutral-600"
      }`}
    >
      <div className="divide-y divide-neutral-600">
        {SLOTS.map((slot) => (
          <div
            className="group/name first:[&>*]:rounded-t-xl last:[&>*]:rounded-b-xl"
            data-animate="hover"
            key={slot}
          >
            {renderSlot(slot)}
          </div>
        ))}
      </div>
      {candidate && isReady && (
        <div className="absolute inset-0 flex flex-col justify-center gap-1 rounded-xl bg-primary-700 px-4">
          <span className="truncate font-medium">
            Voittiko {candidate.firstName} {candidate.lastName}?
          </span>
          <div className="flex gap-2">
            <button
              // biome-ignore lint/a11y/noAutofocus: the question replaces the button that was just pressed
              autoFocus
              className={`${FOCUS} rounded-md bg-white px-3 py-1 font-semibold text-neutral-900 hover:bg-neutral-200 disabled:opacity-60`}
              disabled={busy}
              onClick={async () => {
                await onRecord(candidate.id);
                setCandidate(null);
              }}
              type="button"
            >
              Kirjaa voitto
            </button>
            <button
              className={`${FOCUS} rounded-md px-3 py-1 font-medium hover:bg-primary-600`}
              onClick={() => setCandidate(null)}
              type="button"
            >
              Peru
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
