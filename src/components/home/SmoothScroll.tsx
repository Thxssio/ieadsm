"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { createSceneSteps } from "./sceneSteps";

// Tempo sem atividade até a página seguir sozinha. Fora da capa é maior, para
// não atropelar quem está lendo. Na capa, dá tempo de ver o "100" e o símbolo.
const IDLE_ON_HERO_MS = 14_000;
const IDLE_READING_MS = 20_000;
// Telas por segundo durante a demonstração.
const SPEED = 0.34;
const RAMP_SECONDS = 1.5;
// No toque, a demonstração para em cada cena da abertura por este tempo.
const SCENE_HOLD_MS = 4500;

/**
 * Rolagem com inércia e modo demonstração da home: sem atividade, a página se
 * apresenta sozinha e, no fim, volta ao começo. Rolar, tocar, clicar ou usar o
 * teclado devolve o controle na hora. No toque, a abertura anda cena por cena
 * (sceneSteps.ts). Com movimento reduzido, nada é ligado.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.09,
      allowNestedScroll: true,
    });
    const steps = createSceneSteps(lenis);
    const isTouch = window.matchMedia("(pointer: coarse)");
    let frame = 0;
    let timer = 0;
    let position = 0;
    // A demonstração está passando pelas cenas da abertura.
    let isStepping = false;

    const waitForIdle = () => {
      clearTimeout(timer);
      const isOnHero = window.scrollY < window.innerHeight * 0.4;
      timer = window.setTimeout(
        play,
        isOnHero ? IDLE_ON_HERO_MS : IDLE_READING_MS
      );
    };

    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      isStepping = false;
      waitForIdle();
    };

    const play = () => {
      // Não interrompe menu ou janela aberta, campo em uso nem o mapa.
      const active = document.activeElement;
      const isBusy =
        document.hidden ||
        [
          ...document.querySelectorAll(
            '[role="dialog"], header [aria-expanded="true"]'
          ),
          // O widget do Instagram mantém uma janela invisível na página.
        ].some((el) =>
          el.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          })
        ) ||
        active?.matches("input, textarea, select, iframe");
      if (isBusy) {
        waitForIdle();
        return;
      }
      if (lenis.scroll >= lenis.limit - 10) {
        lenis.scrollTo(0, { immediate: true });
        waitForIdle();
        return;
      }
      if (isTouch.matches) {
        isStepping = steps.forward(() => {
          if (isStepping) timer = window.setTimeout(play, SCENE_HOLD_MS);
        });
        if (isStepping) return;
      }
      position = lenis.scroll;
      let last = 0;
      let elapsed = 0;
      const step = (stamp: number) => {
        const delta = last ? Math.min((stamp - last) / 1000, 0.05) : 0;
        last = stamp;
        elapsed += delta;
        const ramp = Math.min(1, elapsed / RAMP_SECONDS);
        position += delta * SPEED * window.innerHeight * ramp;
        lenis.scrollTo(position, { immediate: true });
        if (position >= lenis.limit) pause();
        else frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    // Mexer o mouse mostra que há alguém lendo, mas não para a demonstração.
    const onMouse = () => {
      if (!frame && !isStepping) waitForIdle();
    };
    // A barra de rolagem não gera eventos de ponteiro: só o de rolagem.
    const onScroll = () => {
      if (isStepping) return;
      if (!frame) waitForIdle();
      else if (Math.abs(window.scrollY - position) > window.innerHeight / 4)
        pause();
    };
    const controls = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const options = { passive: true, capture: true };
    for (const name of controls) window.addEventListener(name, pause, options);
    window.addEventListener("pointermove", onMouse, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    // Janela em tela cheia (leitura de notícia): a página para por trás.
    const onLock = (event: Event) => {
      if ((event as CustomEvent<boolean>).detail) {
        pause();
        lenis.stop();
      } else lenis.start();
    };
    window.addEventListener("page-lock", onLock);
    waitForIdle();

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      for (const name of controls)
        window.removeEventListener(name, pause, options);
      window.removeEventListener("pointermove", onMouse);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("page-lock", onLock);
      steps.destroy();
      lenis.destroy();
    };
  }, []);

  return null;
}
