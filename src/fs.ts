import { constants } from "node:fs";
import { access, lstat, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

export async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

export async function isDirectory(filePath: string): Promise<boolean> {
  try {
    return (await stat(filePath)).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Return undefined when a file doesn't exist. Other errors, such as a failing disk, are thrown:
 * taking them for a missing file would replace it without a backup.
 */
async function unlessMissing<T>(result: Promise<T>): Promise<T | undefined> {
  try {
    return await result;
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    if (code === "ENOENT" || code === "ENOTDIR") return undefined;
    throw error;
  }
}

/** Whether there is anything at a path, including a broken link. */
export async function isTaken(filePath: string): Promise<boolean> {
  return (await unlessMissing(lstat(filePath))) !== undefined;
}

export async function isLink(filePath: string): Promise<boolean> {
  return (await unlessMissing(lstat(filePath)))?.isSymbolicLink() ?? false;
}

export async function readFileIfExists(
  filePath: string,
): Promise<Buffer | undefined> {
  return await unlessMissing(readFile(filePath));
}

export async function readTextFile(filePath: string): Promise<string> {
  return await readFile(filePath, "utf8");
}

export async function listFiles(directory: string): Promise<string[]> {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(directory, entry.name));
  } catch {
    return [];
  }
}
