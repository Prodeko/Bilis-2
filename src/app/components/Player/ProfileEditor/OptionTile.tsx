import type { ReactNode } from "react";
import { HiLockClosed } from "react-icons/hi";

import { Tooltip } from "@ui/Tooltip";

interface Props {
  id: string;
  group: string;
  label: string;
  // Iso esikatselu tai null, jolloin nimi itse on esikatselu
  preview?: ReactNode;
  labelClassName?: string;
  checked: boolean;
  onSelect: () => void;
  // Kertoo, mistä lukitun vaihtoehdon saa
  lockedHint?: string;
}

export const OptionTile = ({
  id,
  group,
  label,
  preview,
  labelClassName = "",
  checked,
  onSelect,
  lockedHint,
}: Props) => {
  const locked = lockedHint !== undefined;
  const hintId = `${group}-${id}-hint`;
  return (
    <label
      className={`group/name group relative flex flex-col justify-center rounded-xl bg-neutral-900 text-center text-sm font-medium text-neutral-100 ring-1 ring-neutral-600 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-white has-[:checked]:ring-4 has-[:checked]:ring-sky-400 ${
        locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-neutral-700"
      }`}
      data-animate="hover"
    >
      {/* Lukittukin saa fokuksen, jotta vihje aukeaa myös näppäimistöllä */}
      <input
        aria-describedby={locked ? hintId : undefined}
        aria-disabled={locked}
        checked={checked}
        className="sr-only"
        name={group}
        onChange={() => {
          if (!locked) onSelect();
        }}
        type="radio"
      />
      <span className={locked ? "opacity-45" : undefined}>
        {preview}
        <span
          className={`block truncate py-2 ${locked && !preview ? "px-6" : "px-2"}`}
          title={label}
        >
          <span className={labelClassName}>{label}</span>
        </span>
      </span>
      {locked && (
        <>
          <HiLockClosed
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-5 w-5 rounded-full bg-neutral-950 p-1 text-neutral-200"
          />
          <Tooltip id={hintId} side="top">
            {lockedHint}
          </Tooltip>
        </>
      )}
    </label>
  );
};
