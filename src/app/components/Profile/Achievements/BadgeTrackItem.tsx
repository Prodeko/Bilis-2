import { FiCheck } from "react-icons/fi";

import { PoolBall } from "@ui/PoolBall";
import { Tooltip } from "@ui/Tooltip";

import type { PlayerBadgeTrack } from "@common/utils/achievements";

const RING_RADIUS = 46;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export const BadgeTrackItem = ({ track }: { track: PlayerBadgeTrack }) => {
  const { name, tiers, current, next, nextText, progressToNext, ball } = track;
  const tooltipId = `badge-${track.id}`;

  return (
    <li
      aria-describedby={tooltipId}
      className="group relative flex flex-col items-center rounded-xl text-center outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: tooltip opens on focus
      tabIndex={0}
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {next && (
          <svg
            aria-hidden="true"
            className="absolute inset-0 -rotate-90"
            viewBox="0 0 100 100"
          >
            <circle
              className="stroke-neutral-700"
              cx="50"
              cy="50"
              fill="none"
              r={RING_RADIUS}
              strokeWidth="4"
            />
            {progressToNext > 0 && (
              <circle
                className="stroke-sky-400"
                cx="50"
                cy="50"
                fill="none"
                r={RING_RADIUS}
                strokeDasharray={`${(progressToNext / 100) * RING_LENGTH} ${RING_LENGTH}`}
                strokeLinecap="round"
                strokeWidth="4"
              />
            )}
          </svg>
        )}
        <PoolBall number={ball} />
      </div>
      <h3
        className={`mt-2 text-lg font-bold leading-tight ${current ? "text-neutral-50" : "text-neutral-400"}`}
      >
        {name}
      </h3>
      <p className="mt-1 text-sm tabular-nums text-neutral-300">
        {nextText ?? "Kaikki saavutettu"}
      </p>
      <Tooltip id={tooltipId}>
        <ol className="flex flex-col gap-1.5 text-left">
          {tiers.map((tier) => (
            <li
              className={`flex items-start gap-2 ${
                tier === current
                  ? "font-bold text-neutral-50"
                  : tier.unlocked
                    ? "text-neutral-200"
                    : "text-neutral-400"
              }`}
              key={tier.id}
            >
              <FiCheck
                aria-label={tier.unlocked ? "Saavutettu" : undefined}
                className={`mt-0.5 shrink-0 ${tier.unlocked ? "text-emerald-400" : "invisible"}`}
              />
              <span>
                {tier.name}
                {tier === next && (
                  <span className="block text-sky-300">{tier.description}</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </Tooltip>
    </li>
  );
};
