"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";

const time = (seconds: number) => {
  if (!Number.isFinite(seconds)) return "0:00";
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

type FullscreenVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
};

/**
 * Player do vídeo da /mensagem: botão grande para começar, barra de progresso
 * que dá para arrastar e controles que somem enquanto o vídeo toca.
 */
export default function VideoPlayer({
  src,
  poster,
  title,
  ratio = "9/16",
  adaptive = false,
}: {
  src: string;
  poster?: string;
  title: string;
  /** Proporção antes de o vídeo carregar. */
  ratio?: string;
  /** Usa a proporção do próprio vídeo; vídeo em pé fica mais estreito. */
  adaptive?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<FullscreenVideo>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [shape, setShape] = useState(ratio);
  const [portrait, setPortrait] = useState(false);

  const measure = useCallback(
    (el: HTMLVideoElement) => {
      setDuration(el.duration);
      if (adaptive && el.videoWidth && el.videoHeight) {
        setShape(`${el.videoWidth}/${el.videoHeight}`);
        setPortrait(el.videoHeight > el.videoWidth);
      }
    },
    [adaptive]
  );

  const reveal = useCallback(() => {
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (video.current && !video.current.paused) setShowControls(false);
    }, 2500);
  }, []);

  // O vídeo pode ter carregado antes da página ficar pronta.
  useEffect(() => {
    const el = video.current;
    if (el && el.readyState >= 1) measure(el);
  }, [measure]);

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    []
  );

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused || el.ended) {
      setStarted(true);
      setEnded(false);
      void el.play();
    } else {
      el.pause();
    }
    reveal();
  };

  const seek = (value: number) => {
    const el = video.current;
    if (!el || !duration) return;
    el.currentTime = value;
    setCurrent(value);
    reveal();
  };

  const toggleMute = () => {
    const el = video.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
    reveal();
  };

  const fullscreen = () => {
    const el = video.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (box.current?.requestFullscreen) {
      void box.current
        .requestFullscreen()
        .catch(() => el.webkitEnterFullscreen?.());
    } else {
      // iPhone: só o próprio vídeo entra em tela cheia.
      el.webkitEnterFullscreen?.();
    }
  };

  const progress = duration ? (current / duration) * 100 : 0;
  const controlsVisible = !started || !playing || showControls;

  return (
    <div
      ref={box}
      className={`group relative overflow-hidden rounded-[1.6rem] bg-[#001230] [&:fullscreen]:rounded-none ${
        adaptive && portrait ? "mx-auto max-w-[24rem]" : ""
      }`}
      onMouseMove={started ? reveal : undefined}
      onTouchStart={started ? reveal : undefined}
    >
      <video
        ref={video}
        // Sem capa, mostra o primeiro instante do vídeo.
        src={poster ? src : `${src}#t=0.1`}
        poster={poster || undefined}
        playsInline
        preload="metadata"
        aria-label={title}
        onClick={started ? toggle : undefined}
        onLoadedMetadata={(e) => measure(e.currentTarget)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={() => {
          setPlaying(true);
          reveal();
        }}
        onPause={() => {
          setPlaying(false);
          setShowControls(true);
        }}
        onEnded={() => {
          setPlaying(false);
          setEnded(true);
          setShowControls(true);
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        style={{ aspectRatio: shape }}
        className="block h-full w-full object-cover"
      />

      {/* Antes de começar e no fim: botão grande no meio. */}
      {!started || ended ? (
        <button
          type="button"
          onClick={toggle}
          className="absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-night/90 via-night/10 to-transparent pb-[7%] text-white"
          aria-label={ended ? "Assistir de novo" : "Assistir ao vídeo"}
        >
          <span className="relative flex h-20 w-20 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-ember/40 [animation-duration:2s]" />
            <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-ember text-night shadow-xl shadow-amber-500/30 transition group-hover:scale-105">
              {ended ? (
                <RotateCcw className="h-8 w-8" aria-hidden="true" />
              ) : (
                <Play
                  className="ml-1 h-9 w-9 fill-current"
                  aria-hidden="true"
                />
              )}
            </span>
          </span>
          <span className="mt-4 text-base font-bold">
            {ended ? "Assistir de novo" : "Assistir"}
          </span>
          <span className="mt-1 text-sm text-blue-100/80">
            {duration ? `${time(duration)} · com som` : "com som"}
          </span>
        </button>
      ) : null}

      {/* Carregando. */}
      {started && buffering && playing ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="h-12 w-12 animate-spin rounded-full border-4 border-white/25 border-t-ember" />
        </div>
      ) : null}

      {/* Pausado no meio: botão de continuar. */}
      {started && !playing && !ended ? (
        <button
          type="button"
          onClick={toggle}
          aria-label="Continuar"
          className="absolute inset-0 flex items-center justify-center bg-night/30"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-night shadow-xl">
            <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
          </span>
        </button>
      ) : null}

      {/* Barra de controles. */}
      {started && !ended ? (
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/90 to-transparent px-4 pb-3 pt-10 transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <div className="relative h-5">
            <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-ember"
                style={{ width: `${progress}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={current}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Posição do vídeo"
              aria-valuetext={`${time(current)} de ${time(duration)}`}
              className="absolute inset-0 h-5 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow"
            />
          </div>
          <div className="mt-1 flex items-center gap-1 text-white">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pausar" : "Tocar"}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/15"
            >
              {playing ? (
                <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
              ) : (
                <Play
                  className="ml-0.5 h-5 w-5 fill-current"
                  aria-hidden="true"
                />
              )}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Ligar o som" : "Tirar o som"}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/15"
            >
              {muted ? (
                <VolumeX className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <span className="ml-1 text-sm tabular-nums text-blue-100">
              {time(current)} / {time(duration)}
            </span>
            <button
              type="button"
              onClick={fullscreen}
              aria-label="Tela cheia"
              className="ml-auto flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/15"
            >
              <Maximize className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
