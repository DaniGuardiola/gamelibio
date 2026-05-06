import { describe, expect, test } from "bun:test";
import { psOutputHasSteam, tasklistOutputHasSteam } from "./process";

describe("Steam process detection", () => {
  test("detects Steam in ps output", () => {
    expect(psOutputHasSteam("node\nsteam\nbash\n")).toBe(true);
    expect(psOutputHasSteam("node\nsteamwebhelper\nbash\n")).toBe(false);
  });

  test("detects Steam in tasklist output", () => {
    expect(tasklistOutputHasSteam('"steam.exe","1234","Console","1","100 K"\r\n')).toBe(true);
    expect(tasklistOutputHasSteam('"steamwebhelper.exe","1234","Console","1","100 K"\r\n')).toBe(
      false,
    );
  });
});
