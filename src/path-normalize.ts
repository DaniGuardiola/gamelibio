import path from "node:path";

export function normalizeSteamPath(
  steamPath: string,
  rootPath: string,
): string {
  if (!isWindowsAbsolutePath(steamPath)) return steamPath;

  const rootDrive = windowsDriveFromMountedPath(rootPath);
  const steamDrive = steamPath.slice(0, 1).toLowerCase();

  if (rootDrive && rootDrive === steamDrive) {
    return path.posix.join(
      `/mnt/${steamDrive}`,
      ...steamPath
        .slice(3)
        .split(/[\\/]+/)
        .filter(Boolean),
    );
  }

  return steamPath;
}

function isWindowsAbsolutePath(value: string): boolean {
  return /^[a-zA-Z]:[\\/]/.test(value);
}

function windowsDriveFromMountedPath(value: string): string | undefined {
  const match = value.match(/^\/mnt\/([a-zA-Z])(?:\/|$)/);
  return match?.[1]?.toLowerCase();
}
