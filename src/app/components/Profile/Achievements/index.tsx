import { Card } from "@ui/Card";
import { POOL_BALL_COLORS, PoolBall } from "@ui/PoolBall";
import { Tooltip } from "@ui/Tooltip";

import type { AchievementStats, XpBreakdown } from "@common/utils/achievements";
import {
  STREAK_BONUS_FROM,
  XP_PER_BADGE_BALL,
  XP_PER_GAME,
  XP_PER_STREAK_WIN,
  XP_PER_UNDER_TABLE_WIN,
  XP_PER_WIN,
  getPlayerProgress,
} from "@common/utils/achievements";

import { BadgeTracks } from "./BadgeTracks";

interface Props {
  stats: AchievementStats;
  seasonRank: number | null;
  awardedBadgeIds: string[];
}

// Mistä XP tulee ja paljonko siitä saa
const XP_SOURCES: { key: keyof XpBreakdown; label: string; rule: string }[] = [
  { key: "games", label: "Games", rule: `${XP_PER_GAME} per game` },
  { key: "wins", label: "Wins", rule: `+${XP_PER_WIN} per win` },
  {
    key: "underTableWins",
    label: "Under the table",
    rule: `+${XP_PER_UNDER_TABLE_WIN} per win`,
  },
  {
    key: "winStreaks",
    label: "Win streaks",
    rule: `+${XP_PER_STREAK_WIN} from win ${STREAK_BONUS_FROM} in a row`,
  },
  {
    key: "achievements",
    label: "Achievements",
    rule: `${XP_PER_BADGE_BALL} × ball number`,
  },
];

const Achievements = ({ stats, seasonRank, awardedBadgeIds }: Props) => {
  const progress = getPlayerProgress(stats, { seasonRank, awardedBadgeIds });
  const xpToNextLevel = progress.nextLevelXp - progress.xp;
  const barColor = POOL_BALL_COLORS[progress.levelColor]?.base;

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
            <Tooltip id="level-details" wide>
              <p className="font-bold tabular-nums text-yellow-300">
                {progress.xp} / {progress.nextLevelXp} XP
              </p>
              <p className="mt-1">{xpToNextLevel} XP to the next level</p>
              <dl className="mt-3 grid grid-cols-[auto_auto] gap-x-4 gap-y-1.5 text-left">
                {XP_SOURCES.map(({ key, label, rule }) => (
                  <div className="contents" key={key}>
                    <dt>
                      {label}
                      <span className="block text-xs text-neutral-400">
                        {rule}
                      </span>
                    </dt>
                    <dd className="text-right font-semibold tabular-nums">
                      {progress.xpBreakdown[key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </Tooltip>
          </div>
        </Card>
      </div>

      <Card>
        <BadgeTracks tracks={progress.badgeTracks} />
      </Card>
    </section>
  );
};

export default Achievements;
