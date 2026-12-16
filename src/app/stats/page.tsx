import { Card } from "@ui/Card";

import { HallOfFame } from "./localComponents/HallOfFame/HallOfFame";
import { TableActivity } from "./localComponents/TableActivity/TableActivity";
import { WeeklyRisers } from "./localComponents/WeeklyRisers/WeeklyRisers";

const StatsPage = async () => {
  return (
    <div className="h-full overflow-y-auto p-8">
      {/* Molemmat puolet täyttävät ruudun, mutta eivät veny isolla näytöllä */}
      <div className="grid gap-6 lg:min-h-[min(100%,42rem)] lg:grid-cols-2">
        <Card>
          <HallOfFame />
        </Card>
        <div className="flex flex-col gap-6">
          <div>
            <Card>
              <WeeklyRisers />
            </Card>
          </div>
          <div className="grow">
            <Card>
              <TableActivity />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export const dynamic = "force-dynamic";

export default StatsPage;
