import { SteamDataParseError } from "./errors.ts";
import type { VdfObject, VdfValue } from "./types.ts";

type Token =
  | { type: "string"; value: string; line: number; column: number }
  | { type: "open"; line: number; column: number }
  | { type: "close"; line: number; column: number };

/** Parse Valve Data Format text into a nested object. */
export function parseVdf(input: string): VdfObject {
  const tokens = tokenize(input);
  let index = 0;

  function next(): Token | undefined {
    return tokens[index++];
  }

  function parseObject(opening?: Token): VdfObject {
    const object: VdfObject = {};

    while (true) {
      const key = next();
      if (!key) {
        if (opening) throw parseError('Missing "}" for the "{"', opening);
        return object;
      }
      if (key.type === "close" && opening) return object;
      if (key.type !== "string") {
        throw parseError("Expected VDF key", key);
      }

      const value = next();
      if (!value || value.type === "close") {
        throw parseError(`Expected value for key "${key.value}"`, value ?? key);
      }

      object[key.value] =
        value.type === "string" ? value.value : parseObject(value);
    }
  }

  return parseObject();
}

/** Serialize a nested object as Valve Data Format text. */
export function stringifyVdf(value: VdfObject): string {
  const lines: string[] = [];
  writeObject(value, lines, 0);
  return `${lines.join("\n")}\n`;
}

function writeObject(value: VdfObject, lines: string[], indent: number): void {
  const prefix = "\t".repeat(indent);

  for (const [key, child] of Object.entries(value)) {
    if (typeof child === "string") {
      lines.push(`${prefix}${quote(key)}\t\t${quote(child)}`);
      continue;
    }

    lines.push(`${prefix}${quote(key)}`);
    lines.push(`${prefix}{`);
    writeObject(child, lines, indent + 1);
    lines.push(`${prefix}}`);
  }
}

function quote(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  let line = 1;
  let column = 1;

  function advance(): string {
    const char = input[index++] ?? "";
    if (char === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
    return char;
  }

  while (index < input.length) {
    const char = input[index];

    if (char === undefined) break;
    if (/\s/.test(char)) {
      advance();
      continue;
    }

    if (char === "/" && input[index + 1] === "/") {
      while (index < input.length && input[index] !== "\n") advance();
      continue;
    }

    if (char === "{") {
      tokens.push({ type: "open", line, column });
      advance();
      continue;
    }

    if (char === "}") {
      tokens.push({ type: "close", line, column });
      advance();
      continue;
    }

    if (char === '"') {
      tokens.push(
        readQuotedString(input, () => ({ index, line, column }), advance),
      );
      continue;
    }

    if (char === "[") {
      throw new SteamDataParseError(
        `VDF conditions are not supported at ${line}:${column}`,
      );
    }

    const token: Token = { type: "string", value: "", line, column };
    while (index < input.length && !/[\s"{}]/.test(input[index]!)) {
      token.value += advance();
    }
    tokens.push(token);
  }

  return tokens;
}

function readQuotedString(
  input: string,
  position: () => { index: number; line: number; column: number },
  advance: () => string,
): Token {
  const start = position();
  advance();
  let value = "";

  while (position().index < input.length) {
    const char = advance();
    if (char === '"') {
      return { type: "string", value, line: start.line, column: start.column };
    }
    if (char === "\\") {
      const escaped = advance();
      value += { n: "\n", t: "\t" }[escaped] ?? escaped;
      continue;
    }
    value += char;
  }

  throw new SteamDataParseError(
    `Unterminated VDF string at ${start.line}:${start.column}`,
  );
}

function parseError(message: string, token: Token): SteamDataParseError {
  return new SteamDataParseError(`${message} at ${token.line}:${token.column}`);
}

/** Narrow a VDF value to an object. */
export function asVdfObject(
  value: VdfValue | undefined,
): VdfObject | undefined {
  return value && typeof value === "object" ? value : undefined;
}
