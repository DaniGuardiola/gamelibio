import { describe, expect, test } from "bun:test";
import { SteamDataParseError } from "../src/errors.ts";
import { parseVdf, stringifyVdf } from "../src/vdf.ts";

describe("parseVdf", () => {
  test("parses nested Steam VDF objects", () => {
    const parsed = parseVdf(`
      "libraryfolders"
      {
        "0"
        {
          "path" "C:\\\\Program Files (x86)\\\\Steam"
          "apps"
          {
            "222222" "5555555555"
          }
        }
      }
    `);

    expect(parsed).toEqual({
      libraryfolders: {
        "0": {
          path: "C:\\Program Files (x86)\\Steam",
          apps: {
            "222222": "5555555555",
          },
        },
      },
    });
  });
});

describe("parseVdf syntax", () => {
  test("reads unquoted keys and values", () => {
    expect(parseVdf('AppState { appid 111111 "name" Example }')).toEqual({
      AppState: { appid: "111111", name: "Example" },
    });
  });

  test("reads escaped characters", () => {
    expect(parseVdf(String.raw`"a" "1\t2\n\"3\"\\4"`)).toEqual({
      a: '1\t2\n"3"\\4',
    });
  });

  test.each([
    ['"a" { "b" "c"', 'Missing "}" for the "{" at 1:5'],
    ['"a" "b" }', "Expected VDF key at 1:9"],
    ['"a" }', 'Expected value for key "a" at 1:5'],
    ['"a"', 'Expected value for key "a" at 1:1'],
    ['"a" "b" [$WIN32]', "VDF conditions are not supported at 1:9"],
  ])("rejects %s", (input, message) => {
    expect(() => parseVdf(input)).toThrow(new SteamDataParseError(message));
  });
});

describe("stringifyVdf", () => {
  test("round trips parsed data", () => {
    const source = `"AppState"
{
	"appid"		"222222"
	"name"		"Example Survival"
}
`;

    expect(parseVdf(stringifyVdf(parseVdf(source)))).toEqual(parseVdf(source));
  });
});
