import { SteamDataParseError } from "./errors.ts";
import type { BinaryVdfObject, BinaryVdfValue } from "./types.ts";

const OBJECT = 0x00;
const STRING = 0x01;
const INT32 = 0x02;
const END = 0x08;

/** Parse Steam's binary VDF format into plain objects. */
export function parseBinaryVdf(input: Uint8Array): BinaryVdfObject {
  return readBinaryVdf(input, false);
}

/** Same as `parseBinaryVdf`, but throws if writing the object back would lose something. */
export function parseBinaryVdfToEdit(input: Uint8Array): BinaryVdfObject {
  return readBinaryVdf(input, true);
}

function readBinaryVdf(input: Uint8Array, lossless: boolean): BinaryVdfObject {
  const reader = new BinaryVdfReader(input, lossless);
  const object = reader.readTopLevelObject();
  reader.expectDone();
  return object;
}

/** Serialize plain objects into Steam's binary VDF format. */
export function stringifyBinaryVdf(input: BinaryVdfObject): Uint8Array {
  const bytes: number[] = [];
  writeObjectFields(bytes, input);
  bytes.push(END);
  return new Uint8Array(bytes);
}

function writeObjectFields(bytes: number[], object: BinaryVdfObject): void {
  for (const [key, value] of Object.entries(object)) {
    if (typeof value === "string") {
      bytes.push(STRING, ...cstring(key), ...cstring(value));
      continue;
    }
    if (typeof value === "number") {
      const buffer = new ArrayBuffer(4);
      new DataView(buffer).setInt32(0, toInt32(value), true);
      bytes.push(INT32, ...cstring(key), ...Array.from(new Uint8Array(buffer)));
      continue;
    }
    bytes.push(OBJECT, ...cstring(key));
    writeObjectFields(bytes, value);
    bytes.push(END);
  }
}

/** Convert a signed or unsigned 32-bit integer to signed, which is how Steam saves them. */
export function toInt32(value: number): number {
  if (!Number.isInteger(value) || value < -(2 ** 31) || value >= 2 ** 32) {
    throw new SteamDataParseError(`Expected a 32-bit integer, got ${value}`);
  }
  return value | 0;
}

function cstring(value: string): number[] {
  if (value.includes("\0")) {
    throw new SteamDataParseError("Text can't have a null character");
  }
  return [...new TextEncoder().encode(value), 0];
}

class BinaryVdfReader {
  private readonly view: DataView;
  private readonly decoder: TextDecoder;
  private offset = 0;

  constructor(
    private readonly input: Uint8Array,
    private readonly lossless: boolean,
  ) {
    this.decoder = new TextDecoder("utf-8", {
      fatal: lossless,
      ignoreBOM: true,
    });
    this.view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  }

  readTopLevelObject(): BinaryVdfObject {
    const object: BinaryVdfObject = {};

    while (!this.done()) {
      const type = this.readByte();
      if (type === END) break;
      this.readField(type, object);
    }

    return object;
  }

  expectDone(): void {
    while (!this.done()) {
      if (this.readByte() !== END) {
        throw new SteamDataParseError(
          `Unexpected trailing binary VDF data at byte ${this.offset - 1}`,
        );
      }
    }
  }

  private readObject(): BinaryVdfObject {
    const object: BinaryVdfObject = {};

    while (true) {
      const type = this.readByte();
      if (type === END) return object;
      this.readField(type, object);
    }
  }

  private readField(type: number, object: BinaryVdfObject): void {
    const start = this.offset;
    const key = this.readCString();
    if (this.lossless && Object.hasOwn(object, key)) {
      throw new SteamDataParseError(`Repeated key "${key}" at byte ${start}`);
    }
    object[key] = this.readValue(type);
  }

  private readValue(type: number): BinaryVdfValue {
    if (type === OBJECT) return this.readObject();
    if (type === STRING) return this.readCString();
    if (type === INT32) return this.readInt32();
    throw new SteamDataParseError(
      `Unsupported binary VDF type ${type} at byte ${this.offset - 1}`,
    );
  }

  private readByte(): number {
    this.ensureAvailable(1);
    return this.input[this.offset++]!;
  }

  private readInt32(): number {
    this.ensureAvailable(4);
    const value = this.view.getInt32(this.offset, true);
    this.offset += 4;
    return value;
  }

  private readCString(): string {
    const start = this.offset;
    while (!this.done() && this.input[this.offset] !== 0) {
      this.offset += 1;
    }
    this.ensureAvailable(1);
    const bytes = this.input.subarray(start, this.offset);
    this.offset += 1;
    try {
      return this.decoder.decode(bytes);
    } catch (cause) {
      throw new SteamDataParseError(
        `Text that isn't valid UTF-8 at byte ${start}`,
        { cause },
      );
    }
  }

  private ensureAvailable(length: number): void {
    if (this.offset + length > this.input.byteLength) {
      throw new SteamDataParseError(
        `Unexpected end of binary VDF at byte ${this.offset}`,
      );
    }
  }

  private done(): boolean {
    return this.offset >= this.input.byteLength;
  }
}
