export class SteamDataError extends Error {
  override readonly name: string = "SteamDataError";
}

export class SteamDataNotFoundError extends SteamDataError {
  override readonly name: string = "SteamDataNotFoundError";
}

export class SteamDataParseError extends SteamDataError {
  override readonly name: string = "SteamDataParseError";
}

export class SteamRunningError extends SteamDataError {
  override readonly name: string = "SteamRunningError";
}
