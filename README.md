# Lazer Beatmap Downloader

A fork for mass downloading osu!lazer beatmaps with a query builder and multi-mirror collection downloader.

## What is New (v2.3.5)
- **5-Mirror Cascade:** Parallel MD5 lookups and automatic `.osz` download failover across five public mirrors (`hinamizawa.ai`, `catboy.best`, `osu.direct`, `nerinyan.moe`, and `nekoha.moe`), including graveyard maps.
- **Bulk Collection Hash Resolution:** Queries the main beatmap database in batches first, then cascades any remaining hashes across all 5 mirrors so full collections resolve accurately.
- **Live Progress Bar & Persistent Scan State:** Real-time scan progress bar, percentage readout, duplicate-scan lock, `Stop & Use Found Sets` button, and full progress persistence across tab switches.
- **Beatmap Validation & `Failed` Quarantine:** Verifies `.osz` ZIP signatures and `.osu` content during download (automatically falling back to alternate mirrors on broken responses) and moves any invalid archives into a `Failed` subfolder before importing.
- **One-Click `Retry Failed Maps`:** Displays the count of quarantined beatmaps in the Downloads Folder panel and lets you re-download all failed sets across the 5-mirror cascade in one click.
- **Batch `osu!.exe` Import & Live `.osz` Counter:** Auto-detects `osu!.exe`, passes `.osz` files directly in batches for both manual and Auto-Import, and shows the live downloaded `.osz` count right on the import button.
- **Read-Only Realm Reader:** Copies `client.realm` to a temp folder with `IsReadOnly = true` so your live osu!lazer database is never locked.
- **Downloads Screen & UI Polish:** Clamped progress bars and ETAs, prevented layout wrapping, added smooth chevron rotation, and linked directly to the Dericore GitHub profile.

## Installation & Downloads
Head over to the [Releases](../../releases) page to download the latest Windows build:
- **Installer:** `Lazer Beatmap Downloader Setup 2.3.5.exe`
- **Portable:** `Lazer-Beatmap-Downloader-2.3.5-win-portable.zip`