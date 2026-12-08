"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { SYMBOL_PARTS, SYMBOL_VIEWBOX } from "@/components/motion/symbolPaths";
import { LOGO_WHITE } from "@/data/site";
import { enterSite, MUTED_KEY } from "./entrance";
import { startLightField, type SceneName } from "./lightEngine";
import { createSceneSounds, type SceneSounds } from "./sceneSounds";

/**
 * Fundo da home: partículas de luz que mudam de forma conforme a seção com
 * `data-scene` que está na tela, com um som para cada forma. Sem WebGL, fica o
 * símbolo parado.
 */
export default function LightField() {
  const rootRef = useRef<HTMLDivElement>(null);
  const soundsRef = useRef<SceneSounds | null>(null);
  const fieldRef = useRef<ReturnType<typeof startLightField>>(null);
  const hasPlayedRef = useRef(false);
  const sceneRef = useRef<SceneName>("intro");
  const [hasWebgl, setHasWebgl] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    let muted = false;
    try {
      muted = localStorage.getItem(MUTED_KEY) === "1";
    } catch {
      // Armazenamento bloqueado: o som segue ligado.
    }
    setIsMuted(muted);
  }, []);

  useEffect(() => {
    if (isMuted) {
      void soundsRef.current?.suspend();
      return;
    }
    const sounds = (soundsRef.current ??= createSceneSounds());
    let isCurrent = true;
    const start = async () => {
      if (sounds.isRunning()) return;
      await sounds.resume();
      if (!isCurrent || hasPlayedRef.current) return;
      hasPlayedRef.current = true;
      // Se o som foi liberado só agora, a abertura recomeça junto com ele.
      fieldRef.current?.replay();
      sounds.enter(sceneRef.current);
    };
    // Tenta de imediato; se o navegador segurar, vale o primeiro clique,
    // toque ou tecla.
    void start();
    const events = ["click", "touchend", "keydown"] as const;
    for (const name of events) window.addEventListener(name, start);
    const onVisibility = () =>
      void (document.hidden
        ? soundsRef.current?.suspend()
        : soundsRef.current?.resume());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      isCurrent = false;
      for (const name of events) window.removeEventListener(name, start);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isMuted]);

  const toggleSound = () => {
    setIsMuted(!isMuted);
    try {
      localStorage.setItem(MUTED_KEY, isMuted ? "0" : "1");
    } catch {
      // A escolha vale só para esta visita.
    }
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // Canvas novo a cada montagem: um contexto WebGL perdido não volta.
    const canvas = document.createElement("canvas");
    canvas.className =
      "absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000";
    root.append(canvas);
    const field = startLightField(canvas, {
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onReady: () => canvas.classList.remove("opacity-0"),
      onScene: (name) => {
        sceneRef.current = name;
        soundsRef.current?.enter(name);
      },
      onShock: () => soundsRef.current?.impact(),
    });
    fieldRef.current = field;
    if (!field) setHasWebgl(false);
    return () => {
      field?.stop();
      void soundsRef.current?.close();
      soundsRef.current = null;
      canvas
        .getContext("webgl")
        ?.getExtension("WEBGL_lose_context")
        ?.loseContext();
      canvas.remove();
    };
  }, []);

  const SoundIcon = isMuted ? VolumeX : Volume2;
  return (
    <>
      <div
        ref={rootRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh bg-night"
      >
        {hasWebgl ? null : (
          <svg
            viewBox={SYMBOL_VIEWBOX}
            className="absolute left-1/2 top-24 h-[45svh] -translate-x-1/2 fill-white/90"
          >
            {Object.values(SYMBOL_PARTS)
              .flat()
              .map((d) => (
                <path key={d.slice(0, 40)} d={d} fillRule="evenodd" />
              ))}
          </svg>
        )}
      </div>
      <button
        type="button"
        onClick={toggleSound}
        aria-label={isMuted ? "Ligar o som" : "Desligar o som"}
        className="fixed right-4 top-20 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-night/50 text-white backdrop-blur-xl transition-colors hover:border-ember hover:bg-ember hover:text-night lg:right-6 lg:top-24"
      >
        <SoundIcon className="h-5 w-5" aria-hidden="true" />
      </button>
      {/* Visível só com data-entrada no html (globals.css). */}
      <div
        role="dialog"
        aria-label="Entrada do site"
        onClick={enterSite}
        onWheel={enterSite}
        className="entrance fixed inset-0 z-[70] flex cursor-pointer flex-col items-center justify-center gap-10 px-6 text-center"
      >
        <img
          src={LOGO_WHITE}
          alt="Assembleia de Deus Santa Maria - RS"
          className="h-40 w-auto md:h-52"
        />
        <button
          type="button"
          className="rounded-full bg-white px-12 py-4 text-lg font-bold text-brand transition-colors hover:bg-ember"
        >
          Entrar
        </button>
        <button
          type="button"
          onClick={(event) => {
            // Sem propagar, para este clique não liberar o som.
            event.stopPropagation();
            toggleSound();
            enterSite();
          }}
          className="flex min-h-11 items-center gap-2 text-blue-100 underline-offset-4 hover:text-white hover:underline"
        >
          <VolumeX className="h-5 w-5" aria-hidden="true" />
          Entrar sem som
        </button>
      </div>
    </>
  );
}
