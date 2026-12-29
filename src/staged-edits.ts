import { SteamDataError } from "./errors.ts";
import type { WriteResult } from "./types.ts";

type Edit<T> = (value: T) => T;

/**
 * Edits made in memory. Committing applies them to what the file contains by then.
 * The values are frozen, because changing them directly would never be saved.
 */
export class StagedEdits<T> {
  /** The value without the staged edits. */
  original: T;
  /** The value with the staged edits. */
  current: T;
  private edits: Edit<T>[] = [];
  private committing = false;

  constructor(original: T) {
    this.original = deepFreeze(structuredClone(original));
    this.current = this.original;
  }

  add(edit: Edit<T>): void {
    this.assertNotCommitting();
    this.current = deepFreeze(edit(this.current));
    this.edits.push(edit);
  }

  /** Write the staged edits to a file, unless there are none. */
  async commit(
    filePath: string,
    write: (update: Edit<T>) => Promise<WriteResult>,
  ): Promise<WriteResult> {
    this.assertNotCommitting();
    if (this.edits.length === 0) return { path: filePath };

    this.committing = true;
    try {
      let written = this.original;
      const result = await write((latest) => {
        written = this.edits.reduce((value, edit) => edit(value), latest);
        return written;
      });
      this.original = deepFreeze(written);
      this.current = this.original;
      this.edits = [];
      return result;
    } finally {
      this.committing = false;
    }
  }

  private assertNotCommitting(): void {
    if (this.committing) {
      throw new SteamDataError(
        "This editor is still being saved. Wait for commit() before using it again.",
      );
    }
  }
}

function deepFreeze<T>(value: T): T {
  if (!Object.isFrozen(value)) {
    if (value instanceof Date) disableSetters(value);
    Object.freeze(value);
    Object.values(value as object).forEach(deepFreeze);
  }
  return value;
}

/** Object.freeze() doesn't stop the methods that change a date. */
function disableSetters(date: Date): void {
  for (const name of Object.getOwnPropertyNames(Date.prototype)) {
    if (name.startsWith("set")) {
      Object.defineProperty(date, name, { value: throwFrozenDate });
    }
  }
}

function throwFrozenDate(): never {
  throw new TypeError("Can't change a date of an editor. Make a copy of it.");
}
