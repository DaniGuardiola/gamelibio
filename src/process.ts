import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { SteamRunningError } from "./errors";

const execFileAsync = promisify(execFile);

/** Best-effort check for a running Steam process. */
export async function isSteamRunning(): Promise<boolean> {
  const checks =
    process.platform === "win32"
      ? [isSteamRunningFromTasklist]
      : [isSteamRunningFromPs, isSteamRunningFromTasklist];
  const results = await Promise.all(checks.map((check) => check()));
  return results.some(Boolean);
}

/** Throw when Steam appears to be running. */
export async function assertSteamClosed(): Promise<void> {
  if (await isSteamRunning()) {
    throw new SteamRunningError(
      "Steam appears to be running. Close Steam before writing, or pass guardSteamProcess: false.",
    );
  }
}

async function isSteamRunningFromPs(): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync("ps", ["-A", "-o", "comm="]);
    return psOutputHasSteam(stdout);
  } catch {
    return false;
  }
}

async function isSteamRunningFromTasklist(): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync("tasklist.exe", ["/NH", "/FO", "CSV"]);
    return tasklistOutputHasSteam(stdout);
  } catch {
    return false;
  }
}

export function psOutputHasSteam(output: string): boolean {
  return output
    .split(/\r?\n/)
    .map((name) => name.trim().toLowerCase())
    .some((name) => name === "steam" || name === "steam.exe");
}

export function tasklistOutputHasSteam(output: string): boolean {
  return output
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase())
    .some((line) => line.startsWith('"steam.exe"') || line.startsWith("steam.exe"));
}
