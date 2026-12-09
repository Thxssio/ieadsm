import type Lenis from "lenis";
import { isWaitingEntrance } from "./entrance";

const DURATION_S = 1.3;
// Folga, em px, para considerar que a página já está numa parada.
const SLACK = 4;
// Quanto o dedo precisa andar para a cena mudar.
const SWIPE_PX = 24;
const SETTLE_MS = 160;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/**
 * Abertura da home no toque: cada deslizada leva a cena inteira até a próxima
 * parada (`data-rest`), sem deixar forma nem texto pela metade. As paradas são
 * frações de 100svh a partir do topo do elemento, separadas por espaço; a
 * última marca o fim da abertura, e dali para baixo a rolagem é livre.
 */
export function createSceneSteps(lenis: Lenis) {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:absolute;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  document.body.append(probe);

  const rests = () => {
    const screen = probe.offsetHeight || window.innerHeight;
    return [...document.querySelectorAll<HTMLElement>("[data-rest]")]
      .flatMap((el) => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        return el.dataset
          .rest!.split(" ")
          .map((fraction) => Math.round(top + Number(fraction) * screen));
      })
      .sort((a, b) => a - b);
  };
  const next = (y: number) => rests().find((rest) => rest > y + SLACK);
  const previous = (y: number) => rests().findLast((rest) => rest < y - SLACK);
  /** Está na abertura, inclusive na última parada. */
  const isInside = (y: number) => y <= (rests().at(-1) ?? -1) + SLACK;

  let isMoving = false;
  let fallback = 0;
  const go = (target: number, onDone?: () => void) => {
    isMoving = true;
    const done = () => {
      clearTimeout(fallback);
      if (!isMoving) return;
      isMoving = false;
      onDone?.();
    };
    // Se outra rolagem interromper esta, o onComplete não vem.
    fallback = window.setTimeout(done, DURATION_S * 1000 + 400);
    lenis.scrollTo(target, {
      duration: DURATION_S,
      easing: easeInOut,
      lock: true,
      force: true,
      onComplete: done,
    });
  };

  let usedTouch = false;
  let touching = false;
  // null: gesto ainda sem decisão; "native": a página rola normalmente.
  let gesture: null | "native" | "captured" | "done" = null;
  let startY = 0;

  const isBusy = (target: EventTarget | null) =>
    isWaitingEntrance() ||
    !(target instanceof Element) ||
    !target.closest("main") ||
    !!target.closest('header, [role="dialog"], .help-bot') ||
    [...document.querySelectorAll('[role="dialog"]')].some((el) =>
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );

  const onTouchStart = (event: TouchEvent) => {
    usedTouch = true;
    touching = true;
    clearTimeout(settleTimer);
    startY = event.touches[0].clientY;
    // Dois dedos (zoom) ou fora da abertura: nada muda.
    gesture =
      event.touches.length > 1 || isBusy(event.target)
        ? "native"
        : isMoving
          ? "captured"
          : null;
  };

  const onTouchMove = (event: TouchEvent) => {
    if (gesture === "native" || !event.cancelable) return;
    if (event.touches.length > 1) {
      gesture = "native";
      return;
    }
    // Positivo: o dedo sobe e a página avança.
    const distance = startY - event.touches[0].clientY;
    if (gesture === null) {
      const y = window.scrollY;
      const target = distance >= 0 ? next(y) : previous(y);
      // Fora da abertura, ou no topo puxando para baixo (recarregar).
      if (!isInside(y) || target === undefined) {
        gesture = "native";
        return;
      }
      gesture = "captured";
    }
    event.preventDefault();
    if (gesture === "captured" && !isMoving && Math.abs(distance) > SWIPE_PX) {
      const y = window.scrollY;
      const target = distance > 0 ? next(y) : previous(y);
      gesture = "done";
      if (target !== undefined) go(target);
    }
  };

  const onTouchEnd = (event: TouchEvent) => {
    if (event.touches.length > 0) return;
    touching = false;
    gesture = null;
  };

  // Se a página parar no meio da abertura (rolagem que veio de baixo, link,
  // volta do navegador), ela se completa até a parada mais próxima.
  let settleTimer = 0;
  const onScroll = () => {
    if (!usedTouch || touching || isMoving) return;
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      const y = window.scrollY;
      const list = rests();
      const last = list.at(-1);
      if (touching || isMoving || last === undefined || y >= last - SLACK)
        return;
      const nearest = list.reduce((a, b) =>
        Math.abs(b - y) < Math.abs(a - y) ? b : a
      );
      if (Math.abs(nearest - y) > SLACK) go(nearest);
    }, SETTLE_MS);
  };

  const passive = { passive: true };
  window.addEventListener("touchstart", onTouchStart, passive);
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onTouchEnd, passive);
  window.addEventListener("touchcancel", onTouchEnd, passive);
  window.addEventListener("scroll", onScroll, passive);

  return {
    isInside,
    /** Leva à próxima parada. Devolve false se já passou da abertura. */
    forward(onDone: () => void) {
      const y = window.scrollY;
      const target = isInside(y) ? next(y) : undefined;
      if (target === undefined) return false;
      go(target, onDone);
      return true;
    },
    destroy() {
      clearTimeout(fallback);
      clearTimeout(settleTimer);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("scroll", onScroll);
      probe.remove();
    },
  };
}
