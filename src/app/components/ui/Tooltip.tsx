import type { ReactNode } from "react";

// Näkyy, kun lähin `group`-elementti on hoverattuna tai fokusoituna.
// Fokus tuo tekstin esiin myös kosketusnäytöllä ja näppäimistöllä.
interface Props {
  id: string;
  children: ReactNode;
  side?: "top" | "bottom";
  // Piilottaa ruudunlukijalta, kun sama tieto on jo muualla
  hidden?: boolean;
}

export const Tooltip = ({
  id,
  children,
  side = "bottom",
  hidden = false,
}: Props) => (
  <div
    aria-hidden={hidden || undefined}
    className={`pointer-events-none invisible absolute left-1/2 z-20 w-max max-w-52 -translate-x-1/2 rounded-xl bg-neutral-950 px-4 py-3 text-center text-sm text-neutral-200 opacity-0 shadow-xl ring-1 ring-neutral-600 transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 motion-reduce:transition-none ${
      side === "top" ? "bottom-full mb-2" : "top-full mt-2"
    }`}
    id={id}
    role="tooltip"
  >
    {children}
  </div>
);
