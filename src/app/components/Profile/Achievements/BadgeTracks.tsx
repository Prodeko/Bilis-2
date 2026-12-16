"use client";

import { useState } from "react";

import type { PlayerBadgeTrack } from "@common/utils/achievements";

import { BadgeTrackItem } from "./BadgeTrackItem";
import { BadgeTrackRow } from "./BadgeTrackRow";

// Oletuksena yksi pallo sarjaa kohti, napista näkyviin kaikki tasot
export const BadgeTracks = ({ tracks }: { tracks: PlayerBadgeTrack[] }) => {
  const [showAll, setShowAll] = useState(false);
  const tiers = tracks.flatMap((track) => track.tiers);
  const unlockedCount = tiers.filter(({ unlocked }) => unlocked).length;

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xl font-bold text-neutral-100 md:text-3xl">
        <h2>Achievements</h2>
        <button
          aria-expanded={showAll}
          className="rounded-lg px-3 py-1.5 text-base font-medium text-sky-300 ring-1 ring-neutral-600 transition-colors hover:bg-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          onClick={() => setShowAll(!showAll)}
          type="button"
        >
          {showAll ? "Show less" : "Show all"}
        </button>
        <p
          aria-label={`${unlockedCount} of ${tiers.length} unlocked`}
          className="tabular-nums md:ml-auto"
        >
          {unlockedCount} / {tiers.length}
        </p>
      </div>
      {showAll ? (
        <ul className="mt-6">
          {tracks.map((track) => (
            <BadgeTrackRow key={track.id} track={track} />
          ))}
        </ul>
      ) : (
        <ul className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-x-2 gap-y-8 md:grid-cols-5">
          {tracks.map((track) => (
            <BadgeTrackItem key={track.id} track={track} />
          ))}
        </ul>
      )}
    </div>
  );
};
