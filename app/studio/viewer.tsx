"use client";
import { useState, useEffect, useRef } from "react";
import {
  Box,
  Image as ImageIcon,
  Plus,
  Play,
  Pause,
  Minus,
  Sun,
  Moon,
  Maximize,
  Minimize,
  RotateCcw,
  X,
} from "lucide-react";
import { catalogue, photo, type Settings } from "../catalogue";
import type { createStudio } from "./controller";

type Props = {
  index: number;
  settings: Settings;
  artwork: ImageBitmap | null;
  expanded: boolean;
  changeExpanded: (on: boolean) => void;
  night: boolean;
  flipLight: () => void;
  photoOn: boolean;
  setPhoto: (v: boolean) => void;
  paused: boolean;
};
export function Viewer({
  index,
  settings,
  artwork,
  expanded,
  changeExpanded,
  night,
  flipLight,
  photoOn,
  setPhoto,
  paused,
}: Props) {
  const mount = useRef<HTMLDivElement>(null),
    shadow = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof createStudio> | null>(null);
  const [ready, setReady] = useState(0),
    [failed, setFailed] = useState(false),
    [playing, setPlaying] = useState(false);
  const item = catalogue[index];
  useEffect(() => {
    let active = true;
    import("./controller")
      .then(({ createStudio }) => {
        if (!active || !mount.current || !shadow.current) return;
        controller.current = createStudio(mount.current, shadow.current, setPlaying);
        setReady((n) => n + 1);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);
  useEffect(() => {
    if (!controller.current) return;
    controller.current.update(item.id, settings, artwork, night);
    controller.current.pause(photoOn || paused);
  }, [ready, item, settings, artwork, night, photoOn, paused]);
  const photoMode = photoOn || failed;
  const keychains = item.id === "keychain" && !photoMode;
  const playback = playing ? "Pause animation" : "Play animation";
  return (
    <section
      className={"viewer" + (photoMode ? " photoMode" : keychains ? " keyStudio" : "")}
      aria-label={item.name + " preview"}
    >
      {keychains && <div className="daylight" aria-hidden="true" />}
      {!failed && item.sample !== false && (
        <div className="modes" role="group" aria-label="Product view">
          <button aria-pressed={!photoOn} onClick={() => setPhoto(false)}>
            <Box />
            3D View
          </button>
          <button aria-pressed={photoOn} onClick={() => setPhoto(true)}>
            <ImageIcon />
            Photo
          </button>
        </div>
      )}
      {expanded && (
        <button
          className="closeView disc"
          onClick={() => changeExpanded(false)}
          aria-label="Close expanded view"
        >
          <X />
        </button>
      )}
      <div className="stage">
        <div className="ground" ref={shadow} />
        <div
          ref={mount}
          className="model"
          role="group"
          tabIndex={photoMode ? -1 : 0}
          aria-label={
            item.name +
            " in 3D. Drag or use arrow keys to rotate, pinch or use plus and minus to zoom, space to spin and zero to reset."
          }
        />
        {!ready && !failed && !photoOn && (
          <div className="loading" role="status" aria-label="Preparing model" />
        )}
        {photoMode && (
          <figure className="still">
            <img
              src={photo(item.id)}
              alt={
                item.sample === false
                  ? "Illustrated " + item.name + " preview"
                  : "Original " + item.name.toLowerCase() + " sample"
              }
            />
            <figcaption>
              {item.sample === false
                ? "Illustrative preview · Sample photo coming soon"
                : "Original sample · Custom options appear in 3D"}
            </figcaption>
          </figure>
        )}
      </div>
      {!photoMode && (
        <div className="tools" role="group" aria-label="Model controls">
          <button
            className="dragTip"
            onClick={() => controller.current?.spin()}
            title="Spin 360°"
            aria-label="Spin 360 degrees"
          >
            <svg
              viewBox="0 0 36 26"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9.2 9.4C4.8 10.4 2 12 2 14c0 3.4 7.3 6.1 16 6.1s16-2.7 16-6.1c0-2-2.9-3.7-7.2-4.7" />
              <path d="m12.1 16 5.2 4.1-5.2 3.5M18 13.9V4.4m-3.2 3.2 3.2-3.2 3.2 3.2" />
            </svg>
            <span>Drag to rotate</span>
          </button>
          {keychains && (
            <button
              title={playback}
              aria-label={playback}
              className="playback"
              disabled={!ready}
              onClick={() => controller.current?.togglePlayback()}
            >
              {playing ? <Pause /> : <Play />}
            </button>
          )}
          <span className="split" />
          <button onClick={() => controller.current?.zoomBy(0.8)} title="Zoom out" aria-label="Zoom out">
            <Minus />
          </button>
          <button onClick={() => controller.current?.zoomBy(1.25)} title="Zoom in" aria-label="Zoom in">
            <Plus />
          </button>
          <span className="split" />
          <button onClick={() => controller.current?.reset()} title="Reset view" aria-label="Reset view">
            <RotateCcw />
          </button>
          <button
            onClick={flipLight}
            title="Change lighting"
            aria-label={night ? "Use daylight" : "Use dusk lighting"}
            aria-pressed={night}
          >
            {night ? <Moon /> : <Sun />}
          </button>
          <button
            onClick={() => changeExpanded(!expanded)}
            title={expanded ? "Exit full view" : "Expand view"}
            aria-label={expanded ? "Exit full view" : "Expand view"}
          >
            {expanded ? <Minimize /> : <Maximize />}
          </button>
        </div>
      )}
    </section>
  );
}
