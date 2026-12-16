import { Card } from "@ui/Card";
import { POOL_BALL_COLORS, PoolBall } from "@ui/PoolBall";
import { Tooltip } from "@ui/Tooltip";

import type { PlayerStats } from "@common/types";
import { getPlayerProgress } from "@common/utils/achievements";

import { BadgeTrackItem } from "./BadgeTrackItem";

interface Props {
  stats: Pick<
    PlayerStats,
    | "totalGames"
    | "wonGames"
    | "longestWinStreak"
    | "uniqueOpponents"
    | "mostGamesAgainstOneOpponent"
    | "mostWinsAgainstOneOpponent"
  >;
  seasonTopTen: boolean;
  awardedBadgeIds: string[];
}

const Achievements = ({ stats, seasonTopTen, awardedBadgeIds }: Props) => {
  const progress = getPlayerProgress(stats, { seasonTopTen, awardedBadgeIds });
  const xpToNextLevel = progress.nextLevelXp - progress.xp;
  const barColor = POOL_BALL_COLORS[progress.levelColor]?.base;
  const unlockedCount = progress.badges.filter(
    (badge) => badge.unlocked,
  ).length;

  return (
    <section
      aria-label="Player level and achievements"
      className="mt-8 flex flex-col gap-8"
    >
      <div>
        <Card>
          <div
            aria-describedby="level-details"
            className="group relative flex flex-col gap-4 rounded-2xl p-6 outline-none focus-visible:ring-2 focus-visible:ring-sky-400 md:flex-row md:items-center md:gap-8"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: tooltip opens on focus
            tabIndex={0}
          >
            <div className="flex shrink-0 items-center gap-5">
              <div aria-label={`Level ${progress.level}`} role="img">
                <PoolBall
                  color={progress.levelColor}
                  number={progress.level}
                  size="md"
                  striped
                />
              </div>
              <h2 className="text-xl font-bold text-neutral-100 md:text-3xl">
                {progress.levelTitle}
              </h2>
            </div>
            <div
              aria-label={`${progress.progressToNextLevel}% to next level`}
              className="h-4 shrink-0 overflow-hidden rounded-full bg-neutral-700 md:shrink md:grow"
              role="progressbar"
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={progress.progressToNextLevel}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progress.progressToNextLevel}%`,
                  background: `repeating-linear-gradient(115deg, ${barColor} 0 18px, #f8fafc 18px 26px)`,
                }}
              />
            </div>
            <div className="hidden md:block">
              <PoolBall
                color={progress.nextLevelColor}
                number={progress.level + 1}
                size="sm"
                striped
              />
            </div>
            <Tooltip id="level-details">
              <p className="font-bold tabular-nums text-yellow-300">
                {progress.xp} / {progress.nextLevelXp} XP
              </p>
              <p className="mt-1">{xpToNextLevel} XP to the next level</p>
              <p className="mt-1">10 XP per game, 5 XP per win</p>
            </Tooltip>
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-4 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-x-4 text-xl font-bold text-neutral-100 md:text-3xl">
            <h2>Achievements</h2>
            <p
              aria-label={`${unlockedCount} of ${progress.badges.length} unlocked`}
              className="tabular-nums"
            >
              {unlockedCount} / {progress.badges.length}
            </p>
          </div>
          <ul className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-x-2 gap-y-8 md:grid-cols-4 xl:grid-cols-8">
            {progress.badgeTracks.map((track) => (
              <BadgeTrackItem key={track.id} track={track} />
            ))}
          </ul>
        </div>
      </Card>
    </section>
  );
};

export default Achievements;
