import { PoolBall } from "@ui/PoolBall";
import { Tooltip } from "@ui/Tooltip";

import type { PlayerBadgeTrack } from "@common/utils/achievements";
import { getBallNumber } from "@common/utils/achievements";

// Sarjan kaikki tasot vierekkäin
export const BadgeTrackRow = ({ track }: { track: PlayerBadgeTrack }) => (
  <li className="grid grid-cols-1 gap-4 border-t border-neutral-700 py-6 lg:grid-cols-[9rem_minmax(0,1fr)]">
    <div>
      <h3 className="text-lg font-bold leading-tight text-neutral-50">
        {track.name}
      </h3>
      <p className="mt-1 text-sm tabular-nums text-neutral-300">
        {track.nextText ?? "Kaikki saavutettu"}
      </p>
    </div>
    <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(6rem,100%),1fr))] gap-x-2 gap-y-6 lg:grid-cols-8">
      {track.tiers.map((tier, index) => {
        const tooltipId = `tier-${tier.id}`;
        return (
          <li
            aria-describedby={tooltipId}
            className="group relative flex flex-col items-center rounded-xl text-center outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            key={tier.id}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: tooltip opens on focus
            tabIndex={0}
          >
            <PoolBall
              number={
                tier.unlocked ? getBallNumber(index + 1, track.tiers.length) : 0
              }
              size="md"
            />
            <p
              className={`mt-2 text-sm font-bold leading-tight ${tier.unlocked ? "text-neutral-50" : "text-neutral-400"}`}
            >
              {tier.name}
              <span className="sr-only">
                {tier.unlocked ? ", saavutettu" : ", ei vielä saavutettu"}
              </span>
            </p>
            <Tooltip id={tooltipId}>
              <p>{tier.description}</p>
              {!tier.unlocked && tier.remaining !== tier.description && (
                <p className="mt-1 text-sky-300">{tier.remaining}</p>
              )}
            </Tooltip>
          </li>
        );
      })}
    </ol>
  </li>
);
