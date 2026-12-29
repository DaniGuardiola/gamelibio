import { expect, test } from "bun:test";
import * as gamelibio from "../src/index.ts";

test("the reference mentions every export", async () => {
  const file = Bun.file(new URL("../docs/reference.md", import.meta.url));
  const reference = await file.text();
  const missing = Object.keys(gamelibio).filter(
    (name) => !new RegExp(String.raw`\b${name}\b`).test(reference),
  );

  expect(missing).toEqual([]);
});
