import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Switch from "react-switch";
import { Browse } from "./Browse";
import Button from "./util/Button";
import { Tooltip } from "./util/Tooltip";

export const Temporary = () => {
  const navigate = useNavigate();
  const [activityText, setActivityText] = useState("Ready");
  const [temp, setTemp] = useState(true);
  const [tempCount, setTempCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const [tempPath, setTempPath] = useState("");
  const [tempAuto, setTempAuto] = useState(false);
  const [moving, setMoving] = useState(false);
  const [tempValid, setTempValid] = useState(true);
  const [isWindows, setIsWindows] = useState(true);

  const updateData = () => {
    window.electron.getTempData().then((data) => {
      setTemp(data.enabled);
      setTempPath(data.path);
      setTempCount(data.count);
      const fc = (data as any).failedCount ?? 0;
      setFailedCount(fc);
      if (!moving && !retrying) {
        if (data.count > 0 && fc > 0) setActivityText(`Ready: ${data.count} beatmap(s) ready to import, ${fc} failed map(s) waiting to retry.`);
        else if (data.count > 0) setActivityText(`Ready: ${data.count} beatmap(s) downloaded and ready to import into osu!lazer.`);
        else if (fc > 0) setActivityText(`${fc} failed beatmap(s) in Failed folder - click Retry Failed Maps or Open on osu! Web.`);
        else setActivityText("Idle: No pending beatmaps in folder.");
      }
      setTempValid(data.valid);
      setTempAuto(data.auto);
    });
  };

  useEffect(() => {
    updateData();
    const iv = setInterval(updateData, 3000);
    window.electron.getPlatform().then(res => setIsWindows(res === "win32"));
    return () => clearInterval(iv);
  }, []);

  const handleToggle = () => { window.electron.setSetting("temp", !temp).then(() => updateData()); };
  const handleSetTempPath = (path: string) => { window.electron.setSetting("tempPath", path).then(() => updateData()); };
  const handleResetPath = () => { window.electron.resetTempPath().then(() => updateData()); };
  const handleSetTempAuto = (auto: boolean) => { window.electron.setSetting("autoTemp", auto).then(() => updateData()); };

  const handleMoveDownloads = () => {
    setMoving(true);
    setActivityText(`Launching osu!lazer and importing ${tempCount} beatmap(s)...`);
    window.electron.moveTempDownloads().then(() => {
      updateData();
      setMoving(false);
    });
  };

  return (
    <div className="content-box flex flex-col items-start gap-6">
      <h1 className="font-bold text-lg">Downloads Folder</h1>
      <div className="flex flex-col">
        <span>All beatmap downloads are downloaded to this folder.</span>
      </div>
      <div className="flex items-center mt-4 gap-2">
        <span className="w-52">Download Path</span>
        <Browse path={tempPath} update={handleSetTempPath} />
      </div>
      <div className="flex items-center mt-4 gap-2">
        <span className="w-52">
          Auto Import
          <Tooltip title="Automatically import downloads from the donwloads folder when downloads are finished. THIS WILL LAUNCH OSU! IN PROCESS" />
        </span>
        <Switch checked={tempAuto} onChange={handleSetTempAuto} />
      </div>
      <div className="flex gap-2">
        <Button disabled={tempCount === 0 || moving} onClick={handleMoveDownloads}>{moving ? "Launching osu!..." : `Launch osu! and import beatmaps (${tempCount})`}</Button>
        {failedCount > 0 && (
          <>
            <Button disabled={retrying} onClick={() => { setRetrying(true); setActivityText(`Queuing ${failedCount} failed map(s) across 4 mirrors...`); window.electron.retryFailedDownloads().then(() => { setRetrying(false); navigate("/downloads"); }); }}>{retrying ? "Queuing..." : `Retry Failed Maps (${failedCount})`}</Button>
            <Button disabled={retrying} onClick={() => { (window.electron as any).openFailedOnOsuWeb().then((n: number) => { setActivityText(`Opened ${n} failed beatmapset(s) on osu.ppy.sh in your browser.`); updateData(); }); }}>{ `Open Failed on osu! Web (${Math.min(failedCount, 10)})` }</Button>
          </>
        )}
      </div>
    </div>
  );
};