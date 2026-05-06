import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { SteamDataNotFoundError } from "./errors";
import { findSteamRoot, findSteamRoots, getDefaultSteamRootCandidates } from "./discovery";

async function createSteamRoot(parent: string, name: string): Promise<string> {
  const rootPath = path.join(parent, name);
  await mkdir(path.join(rootPath, "steamapps"), { recursive: true });
  await mkdir(path.join(rootPath, "userdata"), { recursive: true });
  await writeFile(
    path.join(rootPath, "steamapps", "libraryfolders.vdf"),
    `"libraryfolders"\n{\n}\n`,
  );
  return rootPath;
}

describe("getDefaultSteamRootCandidates", () => {
  test("includes common Steam install paths", () => {
    expect(getDefaultSteamRootCandidates("/home/me")).toContain("/home/me/.local/share/Steam");
    expect(getDefaultSteamRootCandidates("/home/me")).toContain("/mnt/c/Program Files (x86)/Steam");
  });
});

describe("findSteamRoots", () => {
  test("returns matching candidates", async () => {
    const tmp = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const rootPath = await createSteamRoot(tmp, "Steam");

    await expect(
      findSteamRoots({ candidates: [path.join(tmp, "Missing"), rootPath] }),
    ).resolves.toEqual([rootPath]);
  });

  test("findSteamRoot requires a single match", async () => {
    const tmp = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const first = await createSteamRoot(tmp, "SteamA");
    const second = await createSteamRoot(tmp, "SteamB");

    await expect(findSteamRoot({ candidates: [first, second] })).rejects.toThrow(
      SteamDataNotFoundError,
    );
    await expect(findSteamRoot({ candidates: [first] })).resolves.toBe(first);
  });
});
