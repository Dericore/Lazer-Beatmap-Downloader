import { BeatmapDownloadV2, DownloadUpdateV2 } from './../../models/api-v2';
import axios from "axios";
import { DownloadStatus } from "../../models/api";
import { serverUri } from "../ipc/main";
import { shouldBeClosed, window } from "../../main";
import { getAltPath, getDownloadPath, getMaxConcurrentDownloads, getSongsFolder, getTempPath } from "../settings";
import { beatmapIds, loadBeatmaps, markBeatmapDownloaded } from "../beatmaps";
import { clientId, setDownloadStatus } from "./settings";
import { addCollection } from "../collection/collection";
import { emitStatus } from "./downloads";
import { DownloadIPC } from './ipc';
import settings from 'electron-settings';
import fs from 'fs';
import path from 'path';
import { execFile, execFileSync } from 'child_process';

const unwrapAndValidateOsz = (filePath: string): boolean => { try { if (!fs.existsSync(filePath)) return false; const b = fs.readFileSync(filePath); const pk = b.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04])); if (pk < 0 || b.length - pk <= 4096) return false; if (pk > 0) { let end = b.length; const cr = b.indexOf(0x0d); if (cr > 0) { const bnd = b.subarray(0, cr); const tail = b.lastIndexOf(bnd); if (tail > pk) end = tail - 2; } fs.writeFileSync(filePath, b.subarray(pk, end)); } return true; } catch { return false; } };

const isValidOsz = unwrapAndValidateOsz;

enum Status {
  FINISHED,
  PAUSED,
  ERROR
}

export class DownloadController {
  private ids: number[] = [];
  private force: boolean = false;
  private mirrorsOnly: boolean = false;
  private hashes: string[] = [];
  private status: DownloadStatus;
  private startTime: Date;
  private downloadedSinceResume = 0;

  private concurrentDownloads: number = 3;
  private id: string;
  private toDownload: number[] = [];
  private interval: NodeJS.Timer;
  private ipc: DownloadIPC;

  public constructor(id: string, ids: number[], size: number, force: boolean, hashes: string[]) {
    this.id = id;
    this.ids = ids
    this.force = force;
    this.hashes = hashes;

    this.status = {
      id,
      paused: true,
      all: ids,
      completed: [],
      failed: [],
      skipped: [],
      totalSize: size,
      totalProgress: 0,
      force: force,
      speed: 0,
    };
  }

  public getId() {
    return this.id
  }

  public getIds() {
    return this.ids
  }

  public removeIds(ids: number[]) {
    this.ids = this.ids.filter(id => !ids.includes(id))
    this.status.all = this.ids;
    setDownloadStatus(this)
    emitStatus();
  }

  public async createCollection(collectionName: string) {
    await addCollection(this.hashes, collectionName);
  }

  public setStatus(status: DownloadStatus): void {
    this.status = status;
  }

  public getStatus(): DownloadStatus {
    return this.status;
  }

  public setMirrorsOnly(val: boolean) { this.mirrorsOnly = val; }
  public setConcurrentDownloads(number: number) {
    this.concurrentDownloads = number;
  }

  public async resume() {
    this.ipc = new DownloadIPC();
    this.startTime = new Date();
    this.downloadedSinceResume = 0;
    this.status.paused = false
    emitStatus()

    this.concurrentDownloads = await getMaxConcurrentDownloads()
    this.updateDownload("resume")

    await loadBeatmaps();
    const newIds = this.ids.filter((id) => {
      return (
        !this.status.completed.includes(id) &&
        !this.status.skipped.includes(id) &&
        !this.status.failed.includes(id)
      );
    });

    const skipped: number[] = []
    this.toDownload = newIds.filter(id => {
      if (this.force) return true;
      const hasMap = beatmapIds.has(id)
      if (hasMap) skipped.push(id)
      return !hasMap
    })

    if (!this.status.skipped.length) this.status.skipped = skipped

    const downloads: Promise<Status | (() => Promise<void>)>[] = []
    for (let i = 0; i < this.concurrentDownloads; i++) {
      downloads.push(this.downloadBeatmapSet(i))
    }

    const results = await Promise.all(downloads)

    for (const result of results) {
      if (result === Status.FINISHED) {
        this.status.totalProgress = this.status.totalSize;
        emitStatus()
      }
    }

    if (!this.status.paused) this.updateDownload("delete")
    await setDownloadStatus(this)
    if (this.ipc) this.ipc.close();

    const enabled = await settings.get("temp") as boolean
    const autoTemp = await settings.get("autoTemp") as boolean
    if (enabled && autoTemp) await this.moveTempFiles();
  }

  private async moveTempFiles() {
    const tempPath = await getTempPath();
    const altpath = await getAltPath();
    const { handleMoveAllDownloads } = require("../ipc/downloads"); await handleMoveAllDownloads();
  }

  private async postData(url: string, body: unknown) {
    try {
      await axios.post(url, body);
    } catch(err) {
      if (err instanceof Error) {
        this.handleServerError(err)
      }
    }
  }

  public updateDownload(type: DownloadUpdateV2['Type']) {
    this.postData(`${serverUri}/v2/metrics/download/update`, {
      Client: clientId,
      Id: this.id,
      Type: type,
    } as DownloadUpdateV2)
  }

  public pause() {
    this.status.paused = true
    emitStatus()
    this.updateDownload("pause")
    if (this.ipc) this.ipc.close();
  }

  public getDownloadSpeed() {
    const elapsed = new Date().getTime() - this.startTime.getTime();
    return (this.downloadedSinceResume / 1024 / 1024) / (elapsed / 1000);
  }

  private handleServerError(err: Error) {
    if (err.message.includes("502")) {
      this.pause()
      window?.webContents.send("error", "Server is down");
      window?.webContents.send("server-down", true)

      this.interval = setInterval(() => {
        axios.get(`${serverUri}/api`).then(res => {
          if (res.status >= 200 && res.status <= 299) {
            window?.webContents.send("server-down", false)
            this.resume()
            clearInterval(this.interval)
          }
        })
      }, 1000)
    }
  }

  private getNextSetId() {
    return this.toDownload.shift()
  }

  public async downloadFromFallbackMirrors(setId: number, downloadDir: string): Promise<number> {
    const { net } = require("electron");
    const mirrorUrls = [
      "https://catboy.best/d/" + setId,
      "https://osu.direct/api/d/" + setId,
      "https://nerinyan.moe/d/" + setId,
      "https://nekoha.moe/api4/download/" + setId,
    ];
    const outFile = path.join(downloadDir, `${setId}.osz`);
    const fetchViaNet = (url: string): Promise<Buffer> => new Promise((resolve, reject) => {
      const req = net.request({ url, redirect: "follow" });
      req.setHeader("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
      const chunks: Buffer[] = [];
      req.on("response", (res: any) => {
        if (res.statusCode !== 200) { reject(new Error("HTTP " + res.statusCode)); return; }
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
        res.on("error", reject);
      });
      req.on("error", reject);
      req.end();
    });
    for (const url of mirrorUrls) {
      try {
        const b = await fetchViaNet(url);
        const pk = b.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
        if (pk >= 0 && b.length - pk > 4096) {
          fs.writeFileSync(outFile, b.subarray(pk));
          console.log("[Download] Recovered set " + setId + " via Chromium net from " + url);
          return b.length - pk;
        }
      } catch (e: any) {
        console.log("[Download] Mirror failed for " + setId + " (" + url + "):", e?.message);
      }
    }
    throw new Error(`All mirrors failed for beatmapset ${setId}`);
  }

  private async downloadBeatmapSet(index: number): Promise<Status | (() => Promise<void>)> {
    if (shouldBeClosed) return Status.PAUSED
    if (this.status.paused) return Status.PAUSED

    const setId = this.getNextSetId()
    if (setId === undefined) return Status.FINISHED
    const downloadDir = await getDownloadPath()

    try {
      const before = new Date();
      let fileSize = 0;

      try {
        if (this.mirrorsOnly) throw new Error("Mirrors only");
        const res = await this.ipc.download(setId.toString(), downloadDir, index);
        const outPath = path.join(downloadDir, `${setId}.osz`);
        if (!isValidOsz(outPath)) { try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch {} throw new Error("Invalid OSZ"); }
        fileSize = res.Size;
      } catch {
        console.log(`[Download] Primary server failed for ${setId}, trying fallback mirrors...`);
        fileSize = await this.downloadFromFallbackMirrors(setId, downloadDir);
      }

      const after = new Date();
      const difference = after.getTime() - before.getTime();

      markBeatmapDownloaded(setId);
      if (!this.status.completed.includes(setId)) this.status.completed.push(setId);
      this.status.totalProgress += fileSize;
      this.downloadedSinceResume += fileSize;

      const speed = this.getDownloadSpeed()
      this.status.speed = speed

      this.postData(`${serverUri}/v2/metrics/download/beatmap`, {
        Client: clientId,
        Id: this.id,
        SetId: setId.toString(),
        Time: difference / Math.max(this.concurrentDownloads, 1)
      } as BeatmapDownloadV2);
    } catch (err) {
      if (!this.status.failed.includes(setId)) this.status.failed.push(setId);

      if (err instanceof Error) {
        this.handleServerError(err)
      }
    }

    emitStatus()
    return this.downloadBeatmapSet(index)
  }
}
