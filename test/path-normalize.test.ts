import { describe, expect, test } from "bun:test";
import { normalizeSteamPath } from "../src/path-normalize.ts";

describe("normalizeSteamPath", () => {
  test("converts matching Windows paths when root is mounted in WSL", () => {
    expect(
      normalizeSteamPath(
        "C:\\Program Files (x86)\\Steam",
        "/mnt/c/Program Files (x86)/Steam",
      ),
    ).toBe("/mnt/c/Program Files (x86)/Steam");
  });

  test("leaves native paths unchanged", () => {
    expect(
      normalizeSteamPath("/home/user/.steam/steam", "/home/user/.steam/steam"),
    ).toBe("/home/user/.steam/steam");
  });
});
