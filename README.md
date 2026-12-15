# Lazer Beatmap Downloader (Dericore Fork)

A fork of [Doruat/Lazer-Beatmap-Downloader](https://github.com) (originally [nzbasic/batch-beatmap-downloader](https://github.com)) for mass downloading **osu!lazer** beatmaps with a query builder and collection checker.

## What's New in This Fork (`v2.2.0`)
- **Restored Missing Collection Maps Downloader:** Brought back the **Missing Maps** card on the Home screen so you can scan your osu!lazer collections and download every missing beatmapset in one click.
- **osu!lazer Realm Collection Support:** Updated `realmreader` to extract `BeatmapCollection` MD5 hashes directly from `client.realm` and `client_newer_version.realm`.

## Installation & Downloads
Head over to the [**Releases**](../../releases) page to download the latest Windows build:
- **Installer:** `Lazer Beatmap Downloader Setup 2.2.0.exe` — Standard Windows installer with Start Menu & Desktop shortcuts.
- **Portable:** `Lazer-Beatmap-Downloader-2.2.0-win-portable.zip` — Extract anywhere and run `lazer-beatmap-downloader.exe` with no installation required.

## How to Download Missing Collection Maps
1. Open **Lazer Beatmap Downloader**.
2. On the **Home** tab, set your **osu! Main Folder Path** (the folder containing `client.realm` or `client_newer_version.realm`) and your **Downloads Folder** (e.g., your osu!lazer `Temp` folder for auto-import).
3. Scroll down to **Missing Maps** and click **Check Collections**.
4. Click **Download Missing Maps** to queue all missing beatmapsets automatically.

## Credits
- Original Batch Beatmap Downloader by **[nzbasic](https://github.com)**
- osu!lazer port by **[Doruat](https://github.com)**
- Collection restoration & `v2.2.0` fork maintained by **[Dericore](https://github.com)**
