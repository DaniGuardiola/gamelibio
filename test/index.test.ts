import { expect, test } from "bun:test";
import * as main from "../src/index.ts";
import * as steam from "../src/steam.ts";

test("both entry points export the same API", () => {
  expect(main.SteamClient).toBe(steam.SteamClient);
  expect(Object.keys(main)).toEqual(Object.keys(steam));
});
