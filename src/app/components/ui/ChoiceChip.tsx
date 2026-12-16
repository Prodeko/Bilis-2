import type { ReactNode } from "react";

import { Tooltip } from "@ui/Tooltip";

interface Props {
  id: string;
  group: string;
  label: string;
  preview: ReactNode;
  checked: boolean;
  onSelect: () => void;
  // Kertoo, mistä lukitun vaihtoehdon saa
  lockedHint?: string;
}

export const ChoiceChip = ({
  id,
  group,
  label,
  preview,
  checked,
  onSelect,
  lockedHint,
}: Props) => {
  const locked = lockedHint !== undefined;
  const hintId = `${group}-${id}-hint`;
  return (
    <label
      className={`group relative flex items-center gap-3 rounded-full bg-neutral-800 py-1 pl-1 pr-5 font-medium text-neutral-100 ring-1 ring-neutral-600 has-[:checked]:bg-primary-600 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-400 has-[:checked]:ring-2 has-[:checked]:ring-sky-400 ${
        locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-neutral-700"
      }`}
    >
      <input
        aria-describedby={locked ? hintId : undefined}
        checked={checked}
        className="sr-only"
        disabled={locked}
        name={group}
        onChange={onSelect}
        type="radio"
      />
      <span
        className={`flex items-center gap-3 ${locked ? "opacity-40 grayscale" : ""}`}
      >
        {preview}
        {label}
      </span>
      {locked && (
        <Tooltip id={hintId} side="top">
          {lockedHint}
        </Tooltip>
      )}
    </label>
  );
};

export const EmptyPreview = () => (
  <span
    aria-hidden="true"
    className="h-9 w-9 rounded-full border-2 border-dashed border-neutral-500"
  />
);
