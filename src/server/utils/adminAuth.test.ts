import { ADMIN_PASSWORD_HEADER } from "@common/utils/constants";

import { isAdminPassword, isAdminRequest } from "./adminAuth";

const requestWith = (header: string | null) =>
  ({
    headers: {
      get: (name: string) => (name === ADMIN_PASSWORD_HEADER ? header : null),
    },
  }) as unknown as Request;

describe("admin password", () => {
  const original = process.env.ADMIN_PASSWORD;
  afterEach(() => {
    if (original === undefined)
      Reflect.deleteProperty(process.env, "ADMIN_PASSWORD");
    else process.env.ADMIN_PASSWORD = original;
  });

  test.each([undefined, ""])("rejects everyone when it is %p", (value) => {
    Reflect.deleteProperty(process.env, "ADMIN_PASSWORD");
    if (value !== undefined) process.env.ADMIN_PASSWORD = value;
    expect(isAdminPassword(undefined)).toBe(false);
    expect(isAdminPassword("")).toBe(false);
    expect(isAdminPassword("undefined")).toBe(false);
  });

  test("accepts only the right password", () => {
    process.env.ADMIN_PASSWORD = "pöytä 8";
    expect(isAdminPassword("pöytä 8")).toBe(true);
    expect(isAdminPassword("pöytä")).toBe(false);
    expect(isAdminPassword(["pöytä 8"])).toBe(false);
    expect(isAdminRequest(requestWith(encodeURIComponent("pöytä 8")))).toBe(
      true,
    );
    expect(isAdminRequest(requestWith(null))).toBe(false);
    expect(isAdminRequest(requestWith("%"))).toBe(false);
  });
});
