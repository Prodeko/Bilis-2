// Sivupalkin valinnaiset osiot. Valinta tallentuu laitekohtaiseen evästeeseen,
// jotta palvelin osaa piirtää sivupalkin heti oikein.
export const FEATURES = {
  nineBall: { cookie: "show-nine-ball", path: "/9-ball", label: "9-ball" },
  bracket: {
    cookie: "show-vesiviikko-bracket",
    path: "/tournaments",
    label: "Vesiviikon bräketti",
  },
} as const;

export type Feature = keyof typeof FEATURES;
export type FeatureSettings = Record<Feature, boolean>;
