import { beatmapIds } from "../beatmaps";
import { createDownload, deleteDownload, getDownloadsStatus, resumeDownload, resumeDownloads, pauseDownloads, pauseDownload as pause, convertStatus } from "./../download/downloads";
import { E, serverUri } from "./main";
import { currentQueryResult, currentDownloadDetails } from "./query";
import { v4 as uuid } from "uuid";
import axios from "axios";
import { DownloadStartV2 } from "../../models/api-v2";
import { clientId } from "../download/settings";
import { getAltPath, getSongsFolder, getTempPath } from "../settings";
import fs from "fs";
import path from "path";
import { spawn, execSync } from "child_process";
import { shell } from "electron";
import { window } from "../../main";

const hasValidOsuEntry = (zip: Buffer): boolean => {
  let pos = 0;
  while ((pos = zip.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]), pos)) !== -1) {
    if (pos + 46 > zip.length) break;
    const uncompSize = zip.readUInt32LE(pos + 24);
    const nameLen = zip.readUInt16LE(pos + 28);
    const extraLen = zip.readUInt16LE(pos + 30);
    const commentLen = zip.readUInt16LE(pos + 32);
    if (pos + 46 + nameLen <= zip.length) {
      const name = zip.subarray(pos + 46, pos + 46 + nameLen).toString("utf8").toLowerCase();
      if (name.endsWith(".osu") && uncompSize > 64) return true;
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return false;
};

const unwrapOszBuffer = (b: Buffer): Buffer | null => {
  const pk = b.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  if (pk < 0 || b.length - pk <= 4096) return null;
  let clean = b;
  if (pk > 0) {
    let end = b.length;
    const cr = b.indexOf(0x0d);
    if (cr > 0) {
      const bnd = b.subarray(0, cr);
      const tail = b.lastIndexOf(bnd);
      if (tail > pk) end = tail - 2;
    }
    clean = b.subarray(pk, end);
  }
  return hasValidOsuEntry(clean) ? clean : null;
};

export const handleStartDownload = async (event: E, force: boolean, collectionName: string) => {
  const { totalSize, totalSizeForce } = currentDownloadDetails;
  const size = force ? totalSizeForce : totalSize;
  const id = currentQueryResult.Id;
  const ids = currentQueryResult.SetIds.filter(setId => force ? true : !beatmapIds.has(setId));
  await axios.post(`${serverUri}/v2/metrics/download/start`, { Client: clientId, Id: id, SizeRemoved: totalSizeForce - size } as DownloadStartV2);
  const download = createDownload(id, ids, size, force, currentQueryResult.Hashes, collectionName);
  download.resume();
};

export const handleCreateDownload = (event: E, ids: number[], size: number, force: boolean, hashes: string[], collectionName: string) => {
  const download = createDownload(uuid(), ids, size, force, hashes, collectionName);
  download.resume();
};

export const handleGetDownloadsStatus = () => getDownloadsStatus().map(convertStatus);
export const handleResumeDownload = (event: E, downloadId: string) => resumeDownload(downloadId);
export const handleResumeDownloads = resumeDownloads;
export const handlePauseDownload = (event: E, downloadId: string) => pause(downloadId);
export const handlePauseDownloads = pauseDownloads;
export const handleDeleteDownload = (event: E, downloadId: string) => deleteDownload(downloadId);
export const handleMoveAllDownloads = async () => {
  const tempPath = await getTempPath();
  if (!tempPath || !fs.existsSync(tempPath)) {
    window?.webContents.send("error", "Downloads folder is not set or does not exist.");
    return;
  }
  const rawFiles = (await fs.promises.readdir(tempPath)).filter(f => f.toLowerCase().endsWith(".osz"));
  const oszFiles: string[] = [];
  let failedCount = 0;
  const failedDir = path.join(tempPath, "Failed");
  for (const f of rawFiles) {
    const full = path.join(tempPath, f);
    try {
      const rawBuf = await fs.promises.readFile(full);
      const cleanBuf = unwrapOszBuffer(rawBuf);
      if (cleanBuf) {
        if (cleanBuf.length !== rawBuf.length) await fs.promises.writeFile(full, cleanBuf);
        oszFiles.push(full);
      } else {
        if (!fs.existsSync(failedDir)) await fs.promises.mkdir(failedDir, { recursive: true });
        await fs.promises.rename(full, path.join(failedDir, f));
        failedCount++;
      }
    } catch {}
  }
  if (failedCount > 0) window?.webContents.send("error", `Moved ${failedCount} corrupted .osz file(s) to Failed folder.`);
  if (!oszFiles.length) {
    window?.webContents.send("error", "No valid .osz beatmap files found in Downloads folder.");
    return;
  }
  let exePath = await getAltPath();
  if (!exePath || !fs.existsSync(exePath)) {
    const la = process.env.LOCALAPPDATA || "";
    const candidates = [path.join(la, "osulazer", "osu!.exe"), path.join(la, "Programs", "osu!lazer", "osu!.exe")];
    for (const c of candidates) { if (c && fs.existsSync(c)) { exePath = c; break; } }
  }
  if (exePath && fs.existsSync(exePath)) {
    const isOsuRunning = () => {
      try {
        const out = execSync('tasklist /FI "IMAGENAME eq osu!.exe" /NH', { encoding: 'utf8', windowsHide: true });
        return out.toLowerCase().includes("osu!.exe");
      } catch { return false; }
    };
    if (!isOsuRunning()) {
      const bootChild = spawn(exePath, [], { cwd: path.dirname(exePath), detached: true, stdio: "ignore" });
      bootChild.unref();
      for (let w = 0; w < 20; w++) {
        await new Promise(r => setTimeout(r, 500));
        if (isOsuRunning()) break;
      }
      await new Promise(r => setTimeout(r, 2500));
    }
    const songsDir = await getSongsFolder();
    const logsDir = songsDir ? path.join(songsDir, "logs") : "";
    let latestLog = "";
    let startOffset = 0;
    if (logsDir && fs.existsSync(logsDir)) {
      const logs = fs.readdirSync(logsDir).filter(f => f.endsWith(".database.log") && !f.includes("performance")).map(f => ({ f, m: fs.statSync(path.join(logsDir, f)).mtimeMs })).sort((a, b) => b.m - a.m);
      if (logs.length) { latestLog = path.join(logsDir, logs[0].f); startOffset = fs.statSync(latestLog).size; }
    }
    (async () => {
      for (let i = 0; i < oszFiles.length; i += 15) {
        const batch = oszFiles.slice(i, i + 15);
        const child = spawn(exePath, batch, { cwd: path.dirname(exePath), detached: true, stdio: "ignore" });
        child.unref();
        await new Promise(r => setTimeout(r, 1000));
      }
      const rolledBack = new Set<string>();
      let totalMoved = 0;
      for (let tick = 0; tick < 12; tick++) {
        await new Promise(r => setTimeout(r, 2500));
        if (!logsDir || !fs.existsSync(logsDir)) continue;
        const logs = fs.readdirSync(logsDir).filter(f => f.endsWith(".database.log") && !f.includes("performance")).map(f => ({ f, m: fs.statSync(path.join(logsDir, f)).mtimeMs })).sort((a, b) => b.m - a.m);
        if (!logs.length) continue;
        const activeLog = path.join(logsDir, logs[0].f);
        const readFrom = activeLog === latestLog ? startOffset : 0;
        const buf = fs.readFileSync(activeLog);
        if (buf.length <= readFrom) continue;
        const newText = buf.subarray(readFrom).toString("utf8");
        const re = /Could not import \(([^)]+\.osz)\)|first \.osu file of beatmap archive \(([^/\)]+\.osz)/gi;
        let m: RegExpExecArray | null;
        while ((m = re.exec(newText)) !== null) {
          const fn = m[1] ? m[1] : m[2];
          if (fn) rolledBack.add(path.basename(fn));
        }
        for (const fname of Array.from(rolledBack)) {
          const src = path.join(tempPath, fname);
          if (fs.existsSync(src)) {
            if (!fs.existsSync(failedDir)) fs.mkdirSync(failedDir, { recursive: true });
            try { fs.renameSync(src, path.join(failedDir, fname)); totalMoved++; } catch {}
          }
        }
      }
      if (totalMoved > 0) window?.webContents.send("error", "Moved " + totalMoved + " rejected .osz file(s) to Failed folder for mirror retry.");
    })();
  } else {
    for (const f of oszFiles) shell.openPath(f);
  }
};

export const handleRetryFailedDownloads = async () => {
  const tempPath = await getTempPath();
  const failedDir = tempPath ? path.join(tempPath, "Failed") : "";
  if (!failedDir || !fs.existsSync(failedDir)) return 0;
  const raw = (await fs.promises.readdir(failedDir)).filter(f => /^[0-9]+\.osz$/i.test(f));
  const idsToRedownload: number[] = [];
  let unwrappedCount = 0;
  for (const f of raw) {
    const full = path.join(failedDir, f);
    const id = Number(f.replace(/.osz$/i, ""));
    try {
      const rawBuf = await fs.promises.readFile(full);
      const cleanBuf = unwrapOszBuffer(rawBuf);
      if (cleanBuf) {
        await fs.promises.writeFile(path.join(tempPath, f), cleanBuf);
        await fs.promises.unlink(full);
        unwrappedCount++;
        continue;
      }
      await fs.promises.unlink(full);
    } catch {}
    if (id > 0) idsToRedownload.push(id);
  }
  if (idsToRedownload.length > 0) {
    const download = createDownload(uuid(), idsToRedownload, idsToRedownload.length * 15 * 1024 * 1024, true, [], "");
    download.setMirrorsOnly(true);
    download.resume();
  }
  return unwrappedCount + idsToRedownload.length;
};
export const handleOpenFailedOnOsuWeb = async () => {
  const tempPath = await getTempPath();
  const failedDir = tempPath ? path.join(tempPath, "Failed") : "";
  if (!failedDir || !fs.existsSync(failedDir)) return 0;
  const raw = (await fs.promises.readdir(failedDir)).filter(f => /^[0-9]+\.osz$/i.test(f));
  const slice = raw.slice(0, 10);
  for (const f of slice) {
    const id = f.replace(/\.osz$/i, "");
    shell.openExternal("https://osu.ppy.sh/beatmapsets/" + id);
    try { await fs.promises.unlink(path.join(failedDir, f)); } catch {}
  }
  return slice.length;
};