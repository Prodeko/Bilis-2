"use client";

import { cva } from "class-variance-authority";
import { usePathname, useRouter } from "next/navigation";
import { type ComponentPropsWithoutRef, useState } from "react";
import { FiBarChart2, FiCircle, FiGitBranch, FiHome } from "react-icons/fi";

import { PlayerSearch } from "@ui/Sidebar/PlayerSearch";
import { Settings } from "@ui/Sidebar/Settings";
import { SidebarLink } from "@ui/Sidebar/SidebarLink";

import {
  FEATURES,
  type Feature,
  type FeatureSettings,
} from "@common/utils/features";
import useSeasonalMode from "@hooks/useSeasonalMode";

const styles = cva(
  "z-10 flex max-h-screen flex-col justify-between gap-4 bg-gradient-to-tr p-8",
  {
    variants: {
      seasonal: {
        true: "from-primary-900 to-primary-800",
        false: "from-neutral-700 to-neutral-600",
      },
    },
  },
);
interface Props extends ComponentPropsWithoutRef<"aside"> {
  initialSettings: FeatureSettings;
}

export const Sidebar = ({ initialSettings, ...props }: Props) => {
  const { seasonal } = useSeasonalMode();
  const [settings, setSettings] = useState(initialSettings);
  const pathname = usePathname();
  const router = useRouter();

  const changeSetting = (feature: Feature, enabled: boolean) => {
    const { cookie, path } = FEATURES[feature];
    document.cookie = `${cookie}=${enabled}; path=/; max-age=31536000; samesite=lax`;
    setSettings((current) => ({ ...current, [feature]: enabled }));
    // Piilotetulle sivulle ei jäädä, koska sen linkki katoaa sivupalkista
    if (!enabled && pathname === path) router.push("/");
  };

  return (
    <aside {...props} className={styles({ seasonal })}>
      <nav className="flex flex-col items-center gap-6 ">
        <SidebarLink path="/" Icon={FiHome} keepSeason />
        {settings.nineBall && (
          <SidebarLink
            path="/9-ball"
            Icon={FiCircle}
            label="9-ball"
            keepSeason
          />
        )}
        {settings.bracket && (
          <SidebarLink
            path="/tournaments"
            Icon={FiGitBranch}
            label="Turnausbräketti"
          />
        )}
        <SidebarLink path="/stats" Icon={FiBarChart2} />
        <PlayerSearch />
      </nav>
      <div className="flex flex-col items-center gap-6 ">
        <Settings settings={settings} onChange={changeSetting} />
      </div>
    </aside>
  );
};
