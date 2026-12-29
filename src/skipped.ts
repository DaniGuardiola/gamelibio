import { SteamDataParseError } from "./errors.ts";
import type { SteamReadOptions } from "./types.ts";

/** Report an entry that can't be read, when that isn't a reason to fail. */
export function reportUnreadable(
  message: string,
  cause: unknown,
  options: SteamReadOptions,
): void {
  const reason = cause instanceof Error ? cause.message : String(cause);
  const error = new SteamDataParseError(`${message}: ${reason}`, {
    cause,
  });
  if (options.onSkipped) options.onSkipped(error);
  else process.emitWarning(error);
}
