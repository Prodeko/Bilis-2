"use client";

import useSeasonalMode from "@hooks/useSeasonalMode";

interface Props {
  // Käynnissä olevan kauden kuvaus, tai null kun kautta ei ole
  seasonLabel: string | null;
}

export const SeasonSwitch = ({ seasonLabel }: Props) => {
  const { seasonal, toggleSeasonalMode } = useSeasonalMode();
  const options = [
    { label: "All time", value: false, disabled: false, title: undefined },
    {
      label: "Seasonal",
      value: true,
      disabled: seasonLabel === null,
      title: seasonLabel ?? "Kautta ei ole käynnissä",
    },
  ];

  return (
    <fieldset className="mt-4 flex w-fit rounded-full bg-neutral-950 p-1">
      <legend className="sr-only">Tulosten ajanjakso</legend>
      {options.map(({ label, value, disabled, title }) => (
        <button
          aria-pressed={seasonal === value}
          className={`whitespace-nowrap rounded-full px-5 py-2 text-lg font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:text-neutral-500 ${
            seasonal === value
              ? "bg-neutral-50 text-primary-800"
              : "text-neutral-200 enabled:hover:text-white"
          }`}
          disabled={disabled}
          key={label}
          onClick={() => {
            if (seasonal !== value) toggleSeasonalMode();
          }}
          title={title}
          type="button"
        >
          {label}
        </button>
      ))}
    </fieldset>
  );
};
