import { describe, expect, test } from "bun:test";
import { SteamDataParseError } from "../src/errors.ts";
import { parseBinaryVdf, stringifyBinaryVdf } from "../src/binary-vdf.ts";

describe("parseBinaryVdf", () => {
  test("parses nested objects, strings, and signed int32 values", () => {
    const buffer = binaryVdf([
      object("root", [
        stringValue("name", "Example Puzzle"),
        int32Value("appid", -42),
        object("tags", [stringValue("0", "Puzzle"), stringValue("1", "Co-op")]),
      ]),
    ]);

    expect(parseBinaryVdf(buffer)).toEqual({
      root: {
        name: "Example Puzzle",
        appid: -42,
        tags: {
          "0": "Puzzle",
          "1": "Co-op",
        },
      },
    });
  });

  test("stringifies top-level objects with terminators", () => {
    const buffer = stringifyBinaryVdf({
      root: {
        name: "Example",
      },
    });

    expect(buffer.at(-2)).toBe(8);
    expect(buffer.at(-1)).toBe(8);
    expect(parseBinaryVdf(buffer)).toEqual({ root: { name: "Example" } });
  });

  test("rejects keys that would end early", () => {
    expect(() => stringifyBinaryVdf({ "a\0b": "text" })).toThrow(
      SteamDataParseError,
    );
  });

  test("throws on unsupported value types", () => {
    expect(() =>
      parseBinaryVdf(binaryVdf([field(7, "bad", [1, 2, 3, 4])])),
    ).toThrow(SteamDataParseError);
  });
});

function binaryVdf(fields: number[][]): Uint8Array {
  return new Uint8Array(fields.flat());
}

function object(key: string, fields: number[][]): number[] {
  return field(0, key, fields.flat().concat(8));
}

function stringValue(key: string, value: string): number[] {
  return field(1, key, cstring(value));
}

function int32Value(key: string, value: number): number[] {
  const buffer = new ArrayBuffer(4);
  new DataView(buffer).setInt32(0, value, true);
  return field(2, key, Array.from(new Uint8Array(buffer)));
}

function field(type: number, key: string, value: number[]): number[] {
  return [type, ...cstring(key), ...value];
}

function cstring(value: string): number[] {
  return [...new TextEncoder().encode(value), 0];
}
