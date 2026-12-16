import { beatmapIds } from '../beatmaps';
import { createDownload, deleteDownload, getDownloadsStatus, resumeDownload, resumeDownloads, pauseDownloads, pauseDownload as pause, convertStatus } from './../download/downloads';
import { E, serverUri } from './main';
import { currentQueryResult, currentDownloadDetails } from './query';
import { v4 as uuid } from 'uuid'
import axios from 'axios';
import { DownloadStartV2 } from '../../models/api-v2';
import { clientId } from '../download/settings';
import { getAltPath, getSongsFolder, getTempPath } from '../settings';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';

export const handleStartDownload = async (event: E, force: boolean, collectionName: string) => {
  const { totalSize, totalSizeForce } = currentDownloadDetails;
  const size = force ? totalSizeForce : totalSize;

  const id = currentQueryResult.Id
  const ids = currentQueryResult.SetIds.filter(setId => {
    if (force) return true;
    return !beatmapIds.has(setId);
  })

  await axios.post(`${serverUri}/v2/metrics/download/start`, {
    Client: clientId,
    Id: id,
    SizeRemoved: totalSizeForce - size,
  } as DownloadStartV2)

  const download = createDownload(id, ids, size, force, currentQueryResult.Hashes, collectionName)
  download.resume()
};

export const handleCreateDownload = (event: E, ids: number[], size: number, force: boolean, hashes: string[], collectionName: string) => {
  const id = uuid();
  const download = createDownload(id, ids, size, force, hashes, collectionName)
  download.resume()
}

export const handleGetDownloadsStatus = () => {
  return getDownloadsStatus().map(convertStatus);
};

export const handleResumeDownload = (event: E, downloadId: string) => resumeDownload(downloadId);
export const handleResumeDownloads = resumeDownloads;
export const handlePauseDownload = (event: E, downloadId: string) => pause(downloadId);
export const handlePauseDownloads = pauseDownloads;
export const handleDeleteDownload = (event: E, downloadId: string) => deleteDownload(downloadId);

export const handleMoveAllDownloads = async () => {
  const { spawn } = require("child_process");
  const { window } = require("../../main");
  const tempPath = await getTempPath();
  if (!tempPath || !fs.existsSync(tempPath)) {
    window?.webContents.send("error", "Downloads folder is not set or does not exist.");
    return;
  }
  const rawFiles = (await fs.promises.readdir(tempPath)).filter((f: string) => f.toLowerCase().endsWith(".osz"));
  const oszFiles: string[] = [];
  let failedCount = 0;
  const failedDir = path.join(tempPath, "Failed");
  for (const f of rawFiles) {
    const full = path.join(tempPath, f);
    try {
      const buf = await fs.promises.readFile(full);
      if (buf.length > 4096 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
        oszFiles.push(full);
      } else {
        if (!fs.existsSync(failedDir)) await fs.promises.mkdir(failedDir, { recursive: true });
        await fs.promises.rename(full, path.join(failedDir, f));
        failedCount++;
      }
    } catch {}
  }
  if (failedCount > 0) {
    window?.webContents.send("error", "Moved " + failedCount + " corrupted .osz file(s) to Failed folder.");
  }
  if (!oszFiles.length) {
    window?.webContents.send("error", "No .osz beatmap files found in Downloads folder.");
    return;
  }
  let exePath = await getAltPath();
  if (!exePath || !fs.existsSync(exePath)) {
    const candidates = [
      path.join(process.env.LOCALAPPDATA || "", "osulazer", "osu!.exe"),
      path.join(process.env.LOCALAPPDATA || "", "Programs", "osu!lazer", "osu!.exe"),
    ];
    for (const c of candidates) { if (c && fs.existsSync(c)) { exePath = c; break; } }
  }
  if (!exePath || !fs.existsSync(exePath)) {
    window?.webContents.send("error", "Could not find osu!.exe. Set your osu! Executable Path in Settings.");
    return;
  }
  for (let i = 0; i < oszFiles.length; i += 50) {
    const batch = oszFiles.slice(i, i + 50);
    const child = spawn(exePath, batch, { detached: true, stdio: "ignore" });
    child.unref();
  }
};

export const handleRetryFailedDownloads = async () => {
  const { window } = require("../../main");
  const { DownloadController } = require("../download/DownloadController");
  const tempPath = await getTempPath();
  const failedDir = tempPath ? path.join(tempPath, "Failed") : "";
  if (!failedDir || !fs.existsSync(failedDir)) return 0;
  const raw = (await fs.promises.readdir(failedDir)).filter((f: string) => /^\d+\.osz$/i.test(f));
  if (!raw.length) return 0;
  const ctrl = new DownloadController(uuid(), [], 0, true, []);
  let recovered = 0;
  for (const f of raw) {
    const id = Number(f.replace(/\.osz$/i, ""));
    if (!id) continue;
    try {
      await ctrl.downloadFromFallbackMirrors(id, tempPath);
      await fs.promises.unlink(path.join(failedDir, f));
      recovered++;
    } catch {}
  }
  const stillFailed = raw.length - recovered;
  if (stillFailed > 0) {
    window?.webContents.send("error", "Recovered " + recovered + "/" + raw.length + " maps. " + stillFailed + " map(s) unavailable on all mirrors.");
  }
  return recovered;
};
