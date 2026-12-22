// Oikean biljardipallosarjan värit. 0 on vielä lukittu pallo ilman numeroa.
export const POOL_BALL_COLORS: Record<number, { base: string; shade: string }> =
  {
    0: { base: "#475569", shade: "#1e293b" },
    1: { base: "#f5b81c", shade: "#8f5f04" },
    2: { base: "#2563d9", shade: "#0c2a6b" },
    3: { base: "#dc2f3d", shade: "#6d0d17" },
    4: { base: "#7a43c4", shade: "#35156b" },
    5: { base: "#f47b20", shade: "#8a3a05" },
    6: { base: "#178a52", shade: "#053d22" },
    7: { base: "#8c2436", shade: "#3c0a14" },
    8: { base: "#23262e", shade: "#020305" },
  };

const SIZES = {
  sm: "h-9 w-9 text-sm",
  md: "h-16 w-16 text-2xl",
  lg: "h-20 w-20 text-3xl",
};

interface Props {
  number: number;
  // Oletuksena numeron oma väri
  color?: number;
  striped?: boolean;
  size?: keyof typeof SIZES;
}

export const PoolBall = ({
  number,
  color = number,
  striped = false,
  size = "lg",
}: Props) => {
  const { base, shade } = POOL_BALL_COLORS[color] ?? { base: "", shade: "" };
  const body = striped
    ? `linear-gradient(180deg, #f8fafc 20%, ${base} 20% 80%, #f8fafc 80%)`
    : base;
  const shine = number === 0 ? 0.12 : 0.65;
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full ring-1 ring-white/20 ${SIZES[size]}`}
      style={{
        background: `radial-gradient(circle at 32% 20%, rgb(255 255 255 / ${shine}) 0%, transparent 30%), radial-gradient(circle at 42% 36%, transparent 45%, ${shade} 100%), ${body}`,
      }}
    >
      {number > 0 && (
        <span className="flex h-[56%] w-[56%] items-center justify-center rounded-full bg-neutral-50 font-bold leading-none text-neutral-950">
          {number}
        </span>
      )}
    </span>
  );
};
