import { useEffect, useRef, useState } from "react";

import { PlayerName } from "@ui/PlayerName";

import useKeyPress from "@hooks/useKeyPress";
import usePlayerQuery from "@hooks/usePlayerQuery";

const MAX_RESULTS = 5;

interface Props {
  excludedIds: number[];
  busy: boolean;
  onPick: (playerId: number) => void;
  onClose: () => void;
}

export const SlotPicker = ({ excludedIds, busy, onPick, onClose }: Props) => {
  const [text, setText] = useState("");
  const { query, players, isCurrent } = usePlayerQuery(text);
  const results = players
    .filter(({ id }) => !excludedIds.includes(id))
    .slice(0, MAX_RESULTS);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const { handleKeyPress, selectedIdx, setSelectedIdx } = useKeyPress(
    isCurrent && !busy ? results : [],
    ({ id }) => onPick(id),
  );

  // Alimpien paikkojen tulokset voivat jäädä muuten näkymän alle
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the list changes
  useEffect(() => {
    listRef.current?.scrollIntoView({ block: "nearest" });
  }, [players]);

  return (
    <div
      className="relative z-20"
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget)) onClose();
      }}
      ref={containerRef}
    >
      <input
        aria-label="Hae pelaajaa"
        autoComplete="off"
        // biome-ignore lint/a11y/noAutofocus: opened by pressing the slot
        autoFocus
        className="h-11 w-full rounded-[inherit] bg-neutral-950 px-4 outline-none ring-2 ring-inset ring-sky-400 placeholder:text-neutral-400"
        onChange={(event) => {
          setText(event.target.value);
          setSelectedIdx(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
          if (["Enter", "ArrowUp", "ArrowDown"].includes(event.key))
            event.preventDefault();
          handleKeyPress(event);
        }}
        placeholder="Hae pelaajaa"
        value={text}
      />
      {query !== "" && (isCurrent || results.length > 0) && (
        <div
          className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-xl bg-neutral-950 p-1 shadow-2xl ring-1 ring-neutral-600"
          ref={listRef}
        >
          {results.map((player, index) => (
            <button
              data-animate="hover"
              className={`group/name flex h-10 w-full items-center rounded-lg px-3 text-left outline-none hover:bg-neutral-700 focus-visible:bg-neutral-700 ${
                isCurrent && index === selectedIdx ? "bg-neutral-700" : ""
              }`}
              disabled={busy}
              key={player.id}
              onClick={() => onPick(player.id)}
              type="button"
            >
              <span className="truncate">
                <PlayerName player={player} />
              </span>
            </button>
          ))}
          {results.length === 0 && (
            <p className="px-3 py-2 text-neutral-300">Pelaajaa ei löytynyt</p>
          )}
        </div>
      )}
    </div>
  );
};
