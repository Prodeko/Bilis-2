import { Card } from "@ui/Card";
import { Tooltip } from "@ui/Tooltip";

import type { PlayerStats } from "@common/types";
import { getPlayerProgress } from "@common/utils/achievements";

import { BadgeItem } from "./BadgeItem";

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
  const unlocked = progress.badges.filter((badge) => badge.unlocked);
  // Lähimpänä avautumista olevat ensin
  const locked = progress.badges
    .filter((badge) => !badge.unlocked)
    .sort((a, b) => b.progress / b.target - a.progress / a.target);
  const groups = [
    { title: "Unlocked", badges: unlocked },
    { title: "Still to earn", badges: locked },
  ];

  return (
    <section
      aria-label="Player level and achievements"
      className="mt-8 grid items-start gap-8 xl:grid-cols-[minmax(16rem,0.8fr)_minmax(0,2fr)]"
    >
      <div>
        <Card>
          <div
            aria-describedby="level-details"
            className="group relative rounded-2xl p-8 outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: tooltip opens on focus
            tabIndex={0}
          >
            <div className="flex items-center gap-5">
              <div
                aria-label={`Level ${progress.level}`}
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-yellow-500 bg-yellow-950 text-3xl font-black text-yellow-200"
                role="img"
              >
                {progress.level}
              </div>
              <h2 className="text-3xl font-bold text-neutral-100">
                {progress.levelTitle}
              </h2>
            </div>
            <div
              aria-label={`${progress.progressToNextLevel}% to next level`}
              className="mt-6 h-3 overflow-hidden rounded-full bg-neutral-700"
              role="progressbar"
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={progress.progressToNextLevel}
            >
              <div
                className="h-full rounded-full bg-yellow-400"
                style={{ width: `${progress.progressToNextLevel}%` }}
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
        <div className="p-8">
          <div className="flex items-center justify-between gap-4 text-3xl font-bold text-neutral-100">
            <h2>Achievements</h2>
            <p
              aria-label={`${unlocked.length} of ${progress.badges.length} unlocked`}
              className="tabular-nums"
            >
              {unlocked.length} / {progress.badges.length}
            </p>
          </div>
          {groups.map(
            ({ title, badges }) =>
              badges.length > 0 && (
                <div className="mt-8" key={title}>
                  <h3 className="mb-4 text-xl font-semibold text-neutral-200">
                    {title}
                  </h3>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-4 gap-y-8">
                    {badges.map((badge) => (
                      <BadgeItem badge={badge} key={badge.id} />
                    ))}
                  </ul>
                </div>
              ),
          )}
        </div>
      </Card>
    </section>
  );
};

export default Achievements;
