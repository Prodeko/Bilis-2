import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export const PlayerLayoutOuter = ({ children }: Props) => {
  return (
    <div className="grid h-screen grid-rows-[auto_1fr] overflow-y-auto text-neutral-100">
      {children}
    </div>
  );
};
