import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

const ProfileLayout = ({ children }: Props) => {
  return (
    <div className="grid h-screen grid-cols-[minmax(0,_1fr)] grid-rows-[auto_auto_auto] lg:grid-rows-[auto_auto_36rem] overflow-y-auto">
      {children}
    </div>
  );
};

export default ProfileLayout;
