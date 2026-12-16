import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MissingMaps } from "../../models/api";
import { bytesToFileSize } from "../util/fileSize";
import Button from "./util/Button";
interface CollectionProgress { processed: number; total: number; percent: number; found: number; status: string; }
export const FindMissingMaps = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [missing, setMissing] = useState<MissingMaps | null>(null);
  const [progress, setProgress] = useState<CollectionProgress>({ processed: 0, total: 0, percent: 0, found: 0, status: "Preparing collection scan..." });
  useEffect(() => {
    window.electron.listenForCollectionProgress((p) => { setLoading(true); setProgress(p); }); window.electron.listenForCollectionComplete((res) => { setMissing(res); setLoading(false); setCancelling(false); });
    window.electron.getCollectionScanStatus().then((st) => { if (st.isScanning) { setLoading(true); setProgress(st.progress); } else if (st.result) { setMissing(st.result); } });
  }, []);
  const checkCollections = useCallback(async () => {
    setLoading(true); setCancelling(false); setMissing(null);
    setProgress({ processed: 0, total: 0, percent: 0, found: 0, status: "Reading osu!lazer Realm database..." });
    const res = await window.electron.checkCollections();
    setMissing(res); setLoading(false); setCancelling(false);
  }, []);
  const stopAndUseFound = useCallback(async () => { setCancelling(true); await window.electron.cancelCheckCollections(); }, []);
  const download = useCallback(() => { window.electron.createDownload(missing?.ids ?? [], missing?.totalSize ?? 0, false, [], ""); navigate("/downloads"); }, [missing, navigate]);
  return (
    <div className="content-box flex flex-col gap-4 w-full items-start">
      <span className="font-bold text-lg">Download missing maps (from collections)</span>
      <span>These are beatmaps in your collections that you do not have downloaded.</span>
      {!loading ? (
        missing ? (
          missing.ids.length ? (
            <div className="flex flex-col gap-4 w-full">
              <div className="flex items-center gap-4">
                <span>Beatmap Set Count: <strong>{missing.ids.length}</strong></span>
                <span>Estimated Size: <strong>{bytesToFileSize(missing.totalSize)}</strong></span>
              </div>
              <div className="flex gap-2">
                <Button onClick={download}>Download Missing Maps ({missing.ids.length})</Button>
                <Button onClick={checkCollections}>Scan Again</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <span>You have all of your beatmaps downloaded!</span>
              <Button onClick={checkCollections}>Scan Again</Button>
            </div>
          )
        ) : (
          <Button onClick={checkCollections}>Check Collections</Button>
        )
      ) : (
        <div className="flex flex-col gap-3 w-full">
          <div className="flex justify-between">
            <span>{progress.status}</span>
            <span><strong>{progress.percent}%</strong> ({progress.found} missing sets found)</span>
          </div>
          <div className="w-full h-3 bg-monokai-dark rounded overflow-hidden">
            <div className="h-full bg-green-500 transition-all duration-200" style={{ width: `${Math.max(progress.percent, 2)}%` }} />
          </div>
          <div className="flex gap-2">
            <Button onClick={stopAndUseFound}>{cancelling ? "Finishing current batch..." : `Stop & Use ${progress.found} Found Sets`}</Button>
          </div>
        </div>
      )}
    </div>
  );
};