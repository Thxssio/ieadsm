import type Lenis from "lenis";
import { isWaitingEntrance } from "./entrance";

// Duração da transição, conforme a distância (em telas).
const MIN_DURATION_S = 0.6;
const MAX_DURATION_S = 1.3;
// Folga, em px, para considerar que a página já está numa parada.
const SLACK = 4;
// Quanto o dedo precisa andar para a cena mudar.
const SWIPE_PX = 24;
// Tempo parado até completar a cena. No mouse e no trackpad é maior, porque a
// rolagem chega em pulsos e o trackpad segue andando depois do gesto.
const SETTLE_TOUCH_MS = 160;
const SETTLE_WHEEL_MS = 450;

const FORWARD_KEYS = new Set(["ArrowDown", "PageDown", " "]);
const BACKWARD_KEYS = new Set(["ArrowUp", "PageUp"]);

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/**
 * Cenas da abertura da home, sem deixar forma nem texto pela metade. As
 * paradas (`data-rest`) são frações de 100svh a partir do topo do elemento,
 * separadas por espaço; a última marca o fim da abertura, e dali para baixo a
 * rolagem é livre.
 *
 * - Toque: cada deslizada leva até a próxima parada.
 * - Teclado (setas, Page Up/Down, espaço): uma cena por tecla.
 * - Mouse e trackpad: a rolagem é livre, mas se parar no meio de uma cena ela
 *   se completa no sentido em que a pessoa vinha.
 */
export function createSceneSteps(lenis: Lenis) {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:absolute;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  document.body.append(probe);
  const screen = () => probe.offsetHeight || window.innerHeight;

  const rests = () => {
    const height = screen();
    return [...document.querySelectorAll<HTMLElement>("[data-rest]")]
      .flatMap((el) => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        return el.dataset
          .rest!.split(" ")
          .map((fraction) => Math.round(top + Number(fraction) * height));
      })
      .sort((a, b) => a - b);
  };
  const next = (y: number) => rests().find((rest) => rest > y + SLACK);
  const previous = (y: number) => rests().findLast((rest) => rest < y - SLACK);
  /** Está na abertura, inclusive na última parada. */
  const isInside = (y: number) => y <= (rests().at(-1) ?? -1) + SLACK;

  let isMoving = false;
  let isLocked = false;
  let fallback = 0;
  const stopMoving = () => {
    clearTimeout(fallback);
    isMoving = false;
    isLocked = false;
  };
  const go = (target: number, { lock = false, onDone = () => {} } = {}) => {
    const distance = Math.abs(target - window.scrollY) / screen();
    const duration = Math.min(
      MAX_DURATION_S,
      Math.max(MIN_DURATION_S, 0.5 + distance * 0.5)
    );
    isMoving = true;
    isLocked = lock;
    const done = () => {
      if (!isMoving) return;
      stopMoving();
      onDone();
    };
    // Se outra rolagem interromper esta, o onComplete não vem.
    clearTimeout(fallback);
    fallback = window.setTimeout(done, duration * 1000 + 400);
    lenis.scrollTo(target, {
      duration,
      easing: easeInOut,
      lock,
      force: true,
      onComplete: done,
    });
  };

  const isBusy = (target: EventTarget | null) =>
    isWaitingEntrance() ||
    !(target instanceof Element) ||
    !!target.closest('header, [role="dialog"], .help-bot') ||
    [...document.querySelectorAll('[role="dialog"]')].some((el) =>
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );

  // Toque ----------------------------------------------------------------
  let touching = false;
  // null: gesto ainda sem decisão; "native": a página rola normalmente.
  let gesture: null | "native" | "captured" | "done" = null;
  let startY = 0;

  const onTouchStart = (event: TouchEvent) => {
    touching = true;
    clearTimeout(settleTimer);
    startY = event.touches[0].clientY;
    // Dois dedos (zoom) ou fora da página: nada muda.
    gesture =
      event.touches.length > 1 ||
      isBusy(event.target) ||
      !(event.target as Element).closest("main")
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
      if (target !== undefined) go(target, { lock: true });
    }
  };

  const onTouchEnd = (event: TouchEvent) => {
    if (event.touches.length > 0) return;
    touching = false;
    gesture = null;
  };

  // Teclado ----------------------------------------------------------------
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const isForward =
      FORWARD_KEYS.has(event.key) && !(event.key === " " && event.shiftKey);
    const isBackward =
      BACKWARD_KEYS.has(event.key) || (event.key === " " && event.shiftKey);
    if (!isForward && !isBackward) return;
    const target = event.target as Element | null;
    if (
      isBusy(document.body) ||
      target?.closest(
        'input, textarea, select, button, [contenteditable], [role="dialog"], header'
      )
    )
      return;
    const y = window.scrollY;
    if (!isInside(y)) return;
    const rest = isForward ? next(y) : previous(y);
    if (rest === undefined) return;
    // Tecla segurada: não acumula cenas.
    event.preventDefault();
    if (!isMoving) go(rest);
  };

  // Completar ao parar -----------------------------------------------------
  // Vale também para quando a página para no meio por outro motivo (rolagem
  // que veio de baixo, link, volta do navegador).
  let settleTimer = 0;
  let isTouchInput = false;
  let pressing = false;
  // Onde a rolagem atual começou, para saber o sentido.
  let movedFrom: number | null = null;
  let lastTarget = lenis.targetScroll;

  const settle = () => {
    movedFrom ??= window.scrollY;
    lastTarget = lenis.targetScroll;
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(
      () => {
        settleTimer = 0;
        const y = window.scrollY;
        const from = movedFrom ?? y;
        movedFrom = null;
        const list = rests();
        const last = list.at(-1);
        if (touching || pressing || isMoving) return;
        if (last === undefined || y >= last - SLACK) return;
        if (list.some((rest) => Math.abs(rest - y) <= SLACK)) return;
        const direction = Math.sign(y - from);
        const target =
          direction > 0
            ? next(y)
            : direction < 0
              ? previous(y)
              : list.reduce((a, b) =>
                  Math.abs(b - y) < Math.abs(a - y) ? b : a
                );
        if (target !== undefined) go(target);
      },
      isTouchInput ? SETTLE_TOUCH_MS : SETTLE_WHEEL_MS
    );
  };

  const onScroll = () => {
    if (touching || pressing || isMoving) return;
    // A rolagem suave segue deslizando por quase um segundo depois do último
    // giro da roda. A espera conta a partir do giro, não desse deslize.
    if (settleTimer && lenis.targetScroll === lastTarget) return;
    settle();
  };

  // Mexer na roda durante uma transição devolve o controle na hora.
  const onWheel = () => {
    isTouchInput = false;
    // A soltura do botão pode ter acontecido fora da janela.
    pressing = false;
    if (isMoving && !isLocked) stopMoving();
  };
  const onPointerDown = (event: PointerEvent) => {
    isTouchInput = event.pointerType === "touch";
    if (event.pointerType === "mouse") pressing = true;
  };
  // Soltar a barra de rolagem no meio de uma cena também completa.
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !pressing) return;
    pressing = false;
    settle();
  };
  const onTouchInput = () => {
    isTouchInput = true;
  };

  const passive = { passive: true };
  window.addEventListener("touchstart", onTouchStart, passive);
  window.addEventListener("touchstart", onTouchInput, passive);
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onTouchEnd, passive);
  window.addEventListener("touchcancel", onTouchEnd, passive);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("wheel", onWheel, passive);
  window.addEventListener("pointerdown", onPointerDown, passive);
  window.addEventListener("pointerup", onPointerUp, passive);
  window.addEventListener("scroll", onScroll, passive);

  return {
    /** Leva à próxima parada. Devolve false se já passou da abertura. */
    forward(onDone: () => void) {
      const y = window.scrollY;
      const target = isInside(y) ? next(y) : undefined;
      if (target === undefined) return false;
      go(target, { onDone });
      return true;
    },
    destroy() {
      clearTimeout(fallback);
      clearTimeout(settleTimer);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchstart", onTouchInput);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("scroll", onScroll);
      probe.remove();
    },
  };
}
