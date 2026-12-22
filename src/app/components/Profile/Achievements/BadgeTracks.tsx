"use client";

import { useState } from "react";
import { FiChevronDown } from "react-icons/fi";

import type { PlayerBadgeTrack } from "@common/utils/achievements";

import { BadgeTrackItem } from "./BadgeTrackItem";
import { BadgeTrackRow } from "./BadgeTrackRow";

const BEST_TRACK_COUNT = 7;

// Pisimmällä olevat sarjat ensin, tasatilanteessa lähempänä seuraavaa tasoa oleva
const getBestTracks = (tracks: PlayerBadgeTrack[]) =>
  [...tracks]
    .sort((a, b) => b.ball - a.ball || b.progressToNext - a.progressToNext)
    .slice(0, BEST_TRACK_COUNT);

// Suljettuna yksi rivi parhaita, avattuna kaikkien sarjojen kaikki tasot
export const BadgeTracks = ({ tracks }: { tracks: PlayerBadgeTrack[] }) => {
  const [expanded, setExpanded] = useState(false);
  const tiers = tracks.flatMap((track) => track.tiers);
  const unlockedCount = tiers.filter(({ unlocked }) => unlocked).length;

  return (
    <div>
      <h2 className="text-xl font-bold text-neutral-100 md:text-3xl">
        <button
          aria-controls="achievement-tracks"
          aria-expanded={expanded}
          className="group/expand flex w-full items-center gap-4 rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400 md:px-8 md:pb-4 md:pt-8"
          onClick={() => setExpanded(!expanded)}
          type="button"
        >
          Achievements
          <span
            aria-label={`${unlockedCount} of ${tiers.length} unlocked`}
            className="ml-auto tabular-nums"
          >
            {unlockedCount} / {tiers.length}
          </span>
          <FiChevronDown
            aria-hidden="true"
            className={`h-8 w-8 shrink-0 text-neutral-400 transition-transform duration-200 group-hover/expand:text-white motion-reduce:transition-none ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>
      </h2>
      <div className="px-4 pb-4 md:px-8 md:pb-8" id="achievement-tracks">
        {expanded ? (
          <ul>
            {tracks.map((track) => (
              <BadgeTrackRow key={track.id} track={track} />
            ))}
          </ul>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-x-2 gap-y-8 lg:grid-cols-7">
            {getBestTracks(tracks).map((track) => (
              <BadgeTrackItem key={track.id} track={track} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
