import type { ReactNode } from "react";

import { Card } from "@ui/Card";

interface Props {
  id: string;
  title: string;
  action?: ReactNode;
  highlighted: boolean;
  children: ReactNode;
}

export const Section = ({
  id,
  title,
  action,
  highlighted,
  children,
}: Props) => (
  <section
    aria-labelledby={`${id}-title`}
    className={`scroll-mt-24 rounded-2xl transition-shadow duration-500 motion-reduce:transition-none ${
      highlighted ? "ring-4 ring-sky-400" : ""
    }`}
    id={id}
  >
    <Card>
      <div className="p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold" id={`${id}-title`}>
            {title}
          </h2>
          {action}
        </div>
        {children}
      </div>
    </Card>
  </section>
);
