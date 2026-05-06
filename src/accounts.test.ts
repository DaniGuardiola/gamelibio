import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  parseLoginUsers,
  readSteamAccounts,
  steamId64ToUserId,
  userIdToSteamId64,
} from "./accounts";
import { parseVdf } from "./vdf";

describe("Steam account id conversions", () => {
  test("converts between SteamID64 and local user id", () => {
    expect(steamId64ToUserId("76561198083722517")).toBe("123456789");
    expect(userIdToSteamId64("123456789")).toBe("76561198083722517");
  });
});

describe("parseLoginUsers", () => {
  test("parses loginusers.vdf metadata", () => {
    const users = parseLoginUsers(
      parseVdf(`
        "users"
        {
          "76561198083722517"
          {
            "AccountName" "example_account"
            "PersonaName" "Example user"
            "MostRecent" "1"
          }
        }
      `),
    );

    expect(users["76561198083722517"]).toMatchObject({
      AccountName: "example_account",
      PersonaName: "Example user",
    });
  });
});

describe("readSteamAccounts", () => {
  test("combines userdata folders with login metadata", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    await mkdir(path.join(rootPath, "userdata", "123456789", "config", "cloudstorage"), {
      recursive: true,
    });
    await mkdir(path.join(rootPath, "userdata", "123"), { recursive: true });
    await mkdir(path.join(rootPath, "config"), { recursive: true });
    await writeFile(
      path.join(
        rootPath,
        "userdata",
        "123456789",
        "config",
        "cloudstorage",
        "cloud-storage-namespace-1.json",
      ),
      "[]",
    );
    await writeFile(
      path.join(rootPath, "config", "loginusers.vdf"),
      `"users"
{
  "76561198083722517"
  {
    "AccountName" "example_account"
    "PersonaName" "Example user"
    "MostRecent" "1"
  }
}
`,
    );

    await expect(readSteamAccounts(rootPath)).resolves.toMatchObject([
      {
        userId: "123456789",
        steamId64: "76561198083722517",
        accountName: "example_account",
        personaName: "Example user",
        mostRecent: true,
        hasCollections: true,
      },
      {
        userId: "123",
        mostRecent: false,
        hasCollections: false,
      },
    ]);
  });
});
