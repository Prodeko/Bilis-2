import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

const EditLayout = ({ children }: Props) => (
  <div className="h-screen overflow-y-auto text-neutral-100">{children}</div>
);

export default EditLayout;

export const dynamic = "force-dynamic";
