import { randomUUID } from "node:crypto";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { SteamDataError } from "./errors.ts";
import { isLink, isTaken, readFileIfExists } from "./fs.ts";
import { assertSteamUserExists, getUserDataPath } from "./paths.ts";
import { assertSteamClosed } from "./process.ts";
import type { SteamUserId, WriteOptions, WriteResult } from "./types.ts";

type Contents = string | Uint8Array;

let lastChange: Promise<unknown> = Promise.resolve();

/**
 * Run a task that changes the files of a Steam user. There is one queue for all of them, because
 * the same file can have several paths.
 */
export async function changeUserFile<T>(
  rootPath: string,
  userId: SteamUserId,
  filePath: string,
  task: () => Promise<T>,
): Promise<T> {
  const result = lastChange.then(async () => {
    // Missing folders are created, so a wrong id would add a user that doesn't exist.
    await assertSteamUserExists(rootPath, userId);
    await assertNoLinks(getUserDataPath(rootPath), filePath);
    return await task();
  });
  lastChange = result.catch(() => {});
  return await result;
}

/**
 * Replace a file of a Steam user with what `update` returns for its current contents, which are
 * undefined when there is no file.
 */
export async function replaceUserFile(
  rootPath: string,
  userId: SteamUserId,
  filePath: string,
  options: WriteOptions,
  update: (current: Buffer | undefined) => Contents | Promise<Contents>,
): Promise<WriteResult> {
  return await changeUserFile(rootPath, userId, filePath, async () => {
    if (options.guardSteamProcess !== false) await assertSteamClosed();
    const current = await readFileIfExists(filePath);
    const mode = current ? (await stat(filePath)).mode & 0o777 : 0o600;
    const contents = await update(current);

    let backupPath: string | undefined;
    if (current && options.backup !== false) {
      backupPath = await getUnusedBackupPath(filePath);
      await writeFileAtomic(backupPath, current, mode);
    }
    try {
      await writeFileAtomic(filePath, contents, mode);
    } catch (error) {
      // Nothing changed, so this copy would only push out older ones when pruning.
      if (backupPath) await rm(backupPath, { force: true });
      throw error;
    }
    return { path: filePath, backupPath };
  });
}

/** A link could lead to the files of another user, and replacing a linked file removes the link. */
async function assertNoLinks(
  userDataPath: string,
  filePath: string,
): Promise<void> {
  let current = userDataPath;
  for (const name of path.relative(userDataPath, filePath).split(path.sep)) {
    current = path.join(current, name);
    if (await isLink(current)) {
      throw new SteamDataError(`Can't change files through a link: ${current}`);
    }
  }
}

async function getUnusedBackupPath(filePath: string): Promise<string> {
  for (let time = Date.now(); ; time += 1) {
    const backupPath = getBackupPath(filePath, new Date(time));
    if (!(await isTaken(backupPath))) return backupPath;
  }
}

/** Return the path of the backup of a file made at some date. */
export function getBackupPath(filePath: string, date: Date): string {
  return `${filePath}.${date.toISOString().replace(/[:.]/g, "-")}.bak`;
}

async function writeFileAtomic(
  filePath: string,
  contents: Contents,
  mode: number,
): Promise<void> {
  const directory = path.dirname(filePath);
  const tempPath = path.join(
    directory,
    `.${path.basename(filePath)}.${randomUUID()}.tmp`,
  );

  await mkdir(directory, { recursive: true });
  try {
    await writeFile(tempPath, contents, { flag: "wx", mode, flush: true });
    await rename(tempPath, filePath);
  } catch (error) {
    await rm(tempPath, { force: true });
    throw error;
  }
}
