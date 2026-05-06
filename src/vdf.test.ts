import { describe, expect, test } from "bun:test";
import { parseVdf, stringifyVdf } from "./vdf";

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
