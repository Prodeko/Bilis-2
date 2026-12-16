"use client";

import { cva } from "class-variance-authority";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IconType } from "react-icons";

import useSeasonalMode from "@hooks/useSeasonalMode";

export const sidebarItemStyles = cva(
  "flex h-20 w-20 cursor-pointer items-center justify-center rounded-[50%] text-neutral-300 outline-none transition-all duration-150 focus-visible:ring-2 focus-visible:ring-sky-400",
  {
    variants: {
      active: {
        true: "bg-neutral-50 text-primary-800",
        false: "hover:bg-neutral-400 hover:text-primary-800",
      },
    },
  },
);

interface Props {
  path: string;
  Icon: IconType;
  label?: string;
  // Säilyttää kausivalinnan, kun kohdesivukin tukee sitä
  keepSeason?: boolean;
}

export const SidebarLink = ({
  path,
  Icon,
  label,
  keepSeason = false,
}: Props) => {
  const { seasonal } = useSeasonalMode();
  const pathName = usePathname();
  const isActive = pathName?.split("/")[1] === path.slice(1);
  return (
    <Link
      className={sidebarItemStyles({ active: isActive })}
      href={keepSeason && seasonal ? `${path}?seasonal=true` : path}
      aria-label={label}
      title={label}
    >
      <Icon className="h-10 w-10" />
    </Link>
  );
};
