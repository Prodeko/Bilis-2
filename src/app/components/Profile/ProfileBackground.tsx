import Image from "next/image";

import { getReward } from "@common/utils/rewards";
import billiardPic from "@public/images/billiard–closeup.jpg";

interface Props {
  backgroundId: string | null | undefined;
  priority?: boolean;
  // Näytettävä leveys, jotta pienet esikatselut eivät lataa isoa kuvaa
  sizes?: string;
}

// Täyttää lähimmän `relative`-elementin. Ilman valintaa näkyy biljardikuva.
export const ProfileBackground = ({
  backgroundId,
  priority,
  sizes = "100vw",
}: Props) => {
  const background = getReward("backgroundId", backgroundId);
  if (background)
    return (
      <span
        aria-hidden="true"
        className={`absolute inset-0 ${background.className}`}
      />
    );
  return (
    <span aria-hidden="true" className="absolute inset-0">
      <Image
        alt=""
        className="object-cover"
        fill
        priority={priority}
        sizes={sizes}
        src={billiardPic}
      />
      <span className="absolute inset-0 bg-gradient-to-tr from-neutral-900 to-neutral-800 opacity-80" />
    </span>
  );
};
