import type { ReactNode } from "react";

// Näkyy, kun lähin `group`-elementti on hoverattuna tai fokusoituna.
// Fokus tuo tekstin esiin myös kosketusnäytöllä ja näppäimistöllä.
export const Tooltip = ({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) => (
  <div
    className="pointer-events-none invisible absolute left-1/2 top-full z-20 mt-2 w-52 -translate-x-1/2 rounded-xl bg-neutral-950 px-4 py-3 text-center text-sm text-neutral-200 opacity-0 shadow-xl ring-1 ring-neutral-600 transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 motion-reduce:transition-none"
    id={id}
    role="tooltip"
  >
    {children}
  </div>
);
