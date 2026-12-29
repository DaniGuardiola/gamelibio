import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { getArtworkCacheAppPath } from "../src/paths.ts";
import {
  parseArtworkPaths,
  readArtwork,
  readArtworkForApp,
} from "../src/artwork.ts";

describe("artwork", () => {
  test("maps known cached artwork names", () => {
    const directoryPath = "/cache/111111";
    const header = path.join(directoryPath, "header.jpg");
    const custom = path.join(
      directoryPath,
      "abcdef0123456789abcdef0123456789abcdef01.jpg",
    );

    expect(
      parseArtworkPaths(111111, directoryPath, [
        header,
        path.join(directoryPath, "library_600x900.jpg"),
        path.join(directoryPath, "library_header.jpg"),
        path.join(directoryPath, "library_hero.jpg"),
        path.join(directoryPath, "library_hero_blur.jpg"),
        path.join(directoryPath, "logo.png"),
        custom,
      ]),
    ).toEqual({
      appId: 111111,
      directoryPath,
      header,
      libraryHeader: path.join(directoryPath, "library_header.jpg"),
      capsule: path.join(directoryPath, "library_600x900.jpg"),
      hero: path.join(directoryPath, "library_hero.jpg"),
      heroBlur: path.join(directoryPath, "library_hero_blur.jpg"),
      logo: path.join(directoryPath, "logo.png"),
      customImages: [custom],
      files: [
        header,
        path.join(directoryPath, "library_600x900.jpg"),
        path.join(directoryPath, "library_header.jpg"),
        path.join(directoryPath, "library_hero.jpg"),
        path.join(directoryPath, "library_hero_blur.jpg"),
        path.join(directoryPath, "logo.png"),
        custom,
      ],
    });
  });

  test("reads artwork paths from appcache/librarycache", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const artworkPath = getArtworkCacheAppPath(rootPath, 111111);
    await mkdir(artworkPath, { recursive: true });
    await writeFile(path.join(artworkPath, "header.jpg"), "");
    await writeFile(path.join(artworkPath, "logo.png"), "");

    await expect(readArtworkForApp(rootPath, 111111)).resolves.toMatchObject({
      appId: 111111,
      header: path.join(artworkPath, "header.jpg"),
      logo: path.join(artworkPath, "logo.png"),
    });
    await expect(readArtwork(rootPath)).resolves.toMatchObject([
      { appId: 111111 },
    ]);
  });

  test("returns empty data when artwork paths are missing", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));

    await expect(readArtwork(rootPath)).resolves.toEqual([]);
    await expect(readArtworkForApp(rootPath, 111111)).resolves.toMatchObject({
      appId: 111111,
      customImages: [],
      files: [],
    });
  });
});
