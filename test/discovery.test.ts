import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { SteamDataNotFoundError } from "../src/errors.ts";
import {
  findSteamRoot,
  findSteamRoots,
  getDefaultSteamRootCandidates,
} from "../src/discovery.ts";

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
    expect(getDefaultSteamRootCandidates("/home/me")).toContain(
      path.join("/home/me/.var/app/com.valvesoftware.Steam/.local/share/Steam"),
    );
    expect(getDefaultSteamRootCandidates("/home/me")).toContain(
      path.join("/home/me", ".local", "share", "Steam"),
    );
    expect(getDefaultSteamRootCandidates("/home/me")).toContain(
      "/mnt/c/Program Files (x86)/Steam",
    );
  });
});

describe("findSteamRoots", () => {
  test("finds one root when ~/.steam/steam links to ~/.local/share/Steam", async () => {
    const home = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const rootPath = await createSteamRoot(
      path.join(home, ".local", "share"),
      "Steam",
    );
    const linkPath = path.join(home, ".steam", "steam");
    await mkdir(path.dirname(linkPath));
    await symlink(rootPath, linkPath);
    const candidates = getDefaultSteamRootCandidates(home).filter((candidate) =>
      candidate.startsWith(home),
    );

    expect(await findSteamRoots({ candidates })).toEqual([linkPath]);
    expect(await findSteamRoot({ candidates })).toBe(linkPath);
  });

  test("returns matching candidates", async () => {
    const tmp = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const rootPath = await createSteamRoot(tmp, "Steam");

    await expect(
      findSteamRoots({ candidates: [path.join(tmp, "Missing"), rootPath] }),
    ).resolves.toEqual([rootPath]);
  });

  test("findSteamRoot requires a single match", async () => {
    const tmp = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const first = await createSteamRoot(tmp, "SteamA");
    const second = await createSteamRoot(tmp, "SteamB");

    await expect(
      findSteamRoot({ candidates: [first, second] }),
    ).rejects.toThrow(SteamDataNotFoundError);
    await expect(findSteamRoot({ candidates: [first] })).resolves.toBe(first);
  });
});
