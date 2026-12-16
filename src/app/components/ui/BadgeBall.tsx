import type { BadgeRarity } from "@common/utils/achievements";

// Harvinaisuus on pallon väri. Legendary on raidallinen pallo, muut täysiä.
const ballColors: Record<BadgeRarity, { base: string; shade: string }> = {
  Bronze: { base: "#c2703a", shade: "#6b3413" },
  Silver: { base: "#a9b8ca", shade: "#4f6076" },
  Gold: { base: "#f2bd2c", shade: "#946006" },
  Legendary: { base: "#7c4ddb", shade: "#3b1a85" },
};

const LOCKED = { base: "#475569", shade: "#1e293b" };

const sizes = {
  sm: { ball: "h-9 w-9", disc: "text-sm" },
  md: { ball: "h-14 w-14", disc: "text-xl" },
  lg: { ball: "h-20 w-20", disc: "text-3xl" },
};

interface Props {
  icon: string;
  rarity: BadgeRarity;
  size?: keyof typeof sizes;
  locked?: boolean;
}

export const BadgeBall = ({
  icon,
  rarity,
  size = "lg",
  locked = false,
}: Props) => {
  const { base, shade } = locked ? LOCKED : ballColors[rarity];
  const body =
    rarity === "Legendary"
      ? `linear-gradient(180deg, ${locked ? "#64748b" : "#f8fafc"} 18%, ${base} 18% 82%, ${locked ? "#64748b" : "#f8fafc"} 82%)`
      : base;

  return (
    <span
      aria-hidden="true"
      className={`relative flex shrink-0 items-center justify-center rounded-full ${sizes[size].ball}`}
      style={{
        background: `radial-gradient(circle at 32% 22%, rgb(255 255 255 / ${locked ? 0.12 : 0.6}) 0%, transparent 32%), radial-gradient(circle at 42% 36%, transparent 48%, ${shade} 100%), ${body}`,
      }}
    >
      <span
        className={`flex h-[62%] w-[62%] items-center justify-center rounded-full leading-none ${sizes[size].disc} ${
          locked ? "bg-slate-600" : "bg-slate-50"
        }`}
      >
        <span className={locked ? "opacity-50 grayscale" : undefined}>
          {icon}
        </span>
      </span>
    </span>
  );
};
