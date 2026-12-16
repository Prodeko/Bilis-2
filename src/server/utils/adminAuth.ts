import { createHash, timingSafeEqual } from "node:crypto";

import { ADMIN_PASSWORD_HEADER } from "@common/utils/constants";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Jos salasanaa ei ole asetettu, hallinta pysyy kiinni kaikilta
export const isAdminPassword = (password: unknown): boolean => {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof password !== "string") return false;
  return timingSafeEqual(digest(password), digest(expected));
};

export const isAdminRequest = (req: Request): boolean => {
  const header = req.headers.get(ADMIN_PASSWORD_HEADER);
  if (!header) return false;
  try {
    return isAdminPassword(decodeURIComponent(header));
  } catch {
    return false;
  }
};
