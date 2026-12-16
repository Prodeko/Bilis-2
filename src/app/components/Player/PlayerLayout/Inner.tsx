import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export const PlayerLayoutInner = ({ children }: Props) => {
  return (
    <div className="relative flex h-full items-center justify-center py-12 text-neutral-100">
      {children}
    </div>
  );
};
