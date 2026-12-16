"use client";

import Link from "next/link";
import { FiPlus, FiSettings } from "react-icons/fi";

import { sidebarItemStyles } from "@ui/Sidebar/SidebarLink";

import {
  FEATURES,
  type Feature,
  type FeatureSettings,
} from "@common/utils/features";
import { Popover, Switch } from "@headlessui/react";

interface Props {
  settings: FeatureSettings;
  onChange: (feature: Feature, enabled: boolean) => void;
}

export const Settings = ({ settings, onChange }: Props) => (
  <Popover className="relative">
    {({ open, close }) => (
      <>
        <Popover.Button
          aria-label="Asetukset"
          className={sidebarItemStyles({ active: open })}
          title="Asetukset"
        >
          <FiSettings className="h-10 w-10" />
        </Popover.Button>
        <Popover.Panel className="absolute bottom-0 left-full z-50 ml-12 w-80 rounded-2xl border border-neutral-600 bg-neutral-800 p-6 text-neutral-100 shadow-2xl">
          <h2 className="text-2xl font-bold">Asetukset</h2>
          <div className="mt-5 flex flex-col gap-5">
            {(Object.keys(FEATURES) as Feature[]).map((feature) => (
              <Switch.Group
                as="div"
                className="flex items-center justify-between gap-4"
                key={feature}
              >
                <Switch.Label className="cursor-pointer text-lg">
                  {FEATURES[feature].label}
                </Switch.Label>
                <Switch
                  checked={settings[feature]}
                  className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    settings[feature] ? "bg-sky-500" : "bg-neutral-600"
                  }`}
                  onChange={(enabled: boolean) => onChange(feature, enabled)}
                >
                  <span
                    aria-hidden="true"
                    className={`h-6 w-6 rounded-full bg-white transition-transform ${
                      settings[feature] ? "translate-x-6" : ""
                    }`}
                  />
                </Switch>
              </Switch.Group>
            ))}
          </div>
          <Link
            className="mt-6 flex items-center justify-between rounded-xl bg-primary-600 px-4 py-3 text-lg font-semibold outline-none transition-colors hover:bg-primary-500 focus-visible:ring-2 focus-visible:ring-sky-400"
            href="/player/new"
            onClick={() => close()}
          >
            Uusi pelaaja
            <FiPlus aria-hidden="true" className="h-6 w-6" />
          </Link>
          <p className="mt-6 border-t border-neutral-700 pt-4 text-sm text-neutral-400">
            Version 1.4.0 - Innovaatio 💡
          </p>
        </Popover.Panel>
      </>
    )}
  </Popover>
);
