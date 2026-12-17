import {
  ipcRenderer,
} from "electron";
import { DownloadStatus, MissingMaps, ReportedDownloadStatus } from "../models/api";

export const handleStartDownload = (force: boolean, collectionName: string) => {
  return ipcRenderer.invoke("start-download", force, collectionName) as Promise<void>
}

export const handleCreateDownload = (ids: number[], size: number, force: boolean, hashes: string[], collectionName: string) => {
  return ipcRenderer.invoke("create-download", ids, size, force, hashes, collectionName) as Promise<void>
};

export const handlePauseDownload = (downloadId: string) => {
  return ipcRenderer.invoke("pause-download", downloadId) as Promise<void>
};

export const handleCheckCollections = () => {
  return ipcRenderer.invoke("check-collections") as Promise<MissingMaps>
}

export const handleGetDownloadsStatus = () => {
  return ipcRenderer.invoke("get-downloads-status") as Promise<ReportedDownloadStatus[]>;
};

export const handleResumeDownloads = () => {
  return ipcRenderer.invoke("resume-downloads") as Promise<void>
};

export const handleResumeDownload = (downloadId: string) => {
  return ipcRenderer.invoke("resume-download", downloadId) as Promise<void>
};

export const handlePauseDownloads = () => {
  return ipcRenderer.invoke("pause-downloads") as Promise<void>
};

export const handleDeleteDownload = (downloadId: string) => {
  return ipcRenderer.invoke("delete-download", downloadId) as Promise<void>
};

export const handleListenForDownloads = (callback: (downloads: ReportedDownloadStatus[]) => void) => {
  ipcRenderer.on("downloads-status", (event, downloads: ReportedDownloadStatus[]) => {
    callback(downloads)
  })
};

export const handleMoveAllDownloads = () => {
  return ipcRenderer.invoke("move-all-downloads") as Promise<void>
};

export const handleCancelCheckCollections = () => ipcRenderer.invoke("cancel-check-collections") as Promise<void>;
export const handleListenForCollectionProgress = (cb: (p: any) => void) => { ipcRenderer.removeAllListeners("collection-progress"); ipcRenderer.on("collection-progress", (_e, p) => cb(p)); };

export const handleGetCollectionScanStatus = () => ipcRenderer.invoke("get-collection-scan-status") as Promise<{ isScanning: boolean; progress: { processed: number; total: number; percent: number; found: number; status: string }; result: MissingMaps | null }>;

export const handleListenForCollectionComplete = (cb: (res: MissingMaps) => void) => { ipcRenderer.removeAllListeners("collection-complete"); ipcRenderer.on("collection-complete", (_e, res) => cb(res)); };

export const handleRetryFailedDownloads = () => ipcRenderer.invoke("retry-failed-downloads") as Promise<number>;

export const handleOpenFailedOnOsuWeb = () => ipcRenderer.invoke("open-failed-on-osu-web") as Promise<number>;
