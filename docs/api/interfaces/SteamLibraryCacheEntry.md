[**gamelibio**](../README.md)

***

[gamelibio](../README.md) / SteamLibraryCacheEntry

# Interface: SteamLibraryCacheEntry

Per-app metadata from userdata/<userId>/config/librarycache/<appid>.json.

## Properties

### appId

> **appId**: `number`

***

### path

> **path**: `string`

***

### achievements

> **achievements**: `object`

#### total

> **total**: `number`

#### achieved

> **achieved**: `number`

#### highlighted

> **highlighted**: [`SteamCachedAchievement`](SteamCachedAchievement.md)[]

#### unachieved

> **unachieved**: [`SteamCachedAchievement`](SteamCachedAchievement.md)[]

#### achievedHidden

> **achievedHidden**: [`SteamCachedAchievement`](SteamCachedAchievement.md)[]

***

### raw

> **raw**: [`SteamLibraryCacheNamespace`](../type-aliases/SteamLibraryCacheNamespace.md)
