# Lazer Beatmap Downloader

A fork for mass downloading osu!lazer beatmaps with a query builder and multi-mirror collection downloader.

## What is New (v2.3.1)
- **5-Mirror Cascade:** Parallel MD5 lookups and automatic .osz download failover across five public mirrors (hinamizawa.ai, catboy.best, osu.direct, nerinyan.moe, and nekoha.moe), including graveyard maps.
- **Live Progress Bar & Cancel:** Real-time scan progress bar, percentage readout, duplicate-scan lock, and Stop & Use Found Sets button.
- **Read-Only Realm Reader:** Copies client.realm to a temp folder with IsReadOnly = true so your live osu!lazer database is never locked.

## Installation & Downloads
Head over to the [Releases](../../releases) page to download the latest Windows build:
- **Installer:** Lazer Beatmap Downloader Setup 2.3.1.exe
- **Portable:** Lazer-Beatmap-Downloader-2.3.1-win-portable.zip