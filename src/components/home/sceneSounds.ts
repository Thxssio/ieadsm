import type { SceneName } from "./lightEngine";

/**
 * No iPhone, a chave de silencioso cala o Web Audio, a não ser que a página se
 * declare como reprodução de mídia (Safari recente; outros navegadores ignoram).
 * Com o som do site desligado, volta ao padrão.
 */
function setMediaPlayback(isOn: boolean) {
  const { audioSession } = navigator as Navigator & {
    audioSession?: { type: string };
  };
  if (audioSession) audioSession.type = isOn ? "playback" : "auto";
}

/**
 * Efeitos sonoros da home, gerados na hora com Web Audio (nenhum arquivo é
 * baixado). O navegador pode segurar o som até o primeiro clique, toque ou tecla.
 */
export function createSceneSounds() {
  setMediaPlayback(true);
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.55;
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter).connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  // Reverberação de nave de igreja: ruído que decai em 3,5 segundos.
  const length = ctx.sampleRate * 3.5;
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (const channel of [0, 1]) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const hall = ctx.createConvolver();
  hall.buffer = impulse;
  const hallLevel = ctx.createGain();
  hallLevel.gain.value = 0.5;
  hall.connect(hallLevel).connect(master);

  /** Volume que sobe até `peak` e some; ligado à saída e à reverberação. */
  const envelope = (
    at: number,
    attack: number,
    release: number,
    peak: number
  ) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
    gain.connect(master);
    gain.connect(hall);
    return gain;
  };

  const tone = (
    frequency: number,
    delay: number,
    attack: number,
    release: number,
    peak: number,
    type: OscillatorType = "sine"
  ) => {
    const at = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.connect(envelope(at, attack, release, peak));
    oscillator.start(at);
    oscillator.stop(at + attack + release + 0.05);
    return oscillator;
  };

  /** Sopro: ruído filtrado que varre de uma frequência a outra. */
  const sweep = (
    from: number,
    to: number,
    delay: number,
    attack: number,
    release: number,
    peak: number,
    sharpness = 0.8
  ) => {
    const at = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = sharpness;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + attack + release);
    source.connect(filter).connect(envelope(at, attack, release, peak));
    source.start(at, Math.random() * 2);
    source.stop(at + attack + release + 0.05);
  };

  const whoosh = () => sweep(180, 1500, 0, 0.5, 0.9, 0.22);

  /** Acorde sustentado, como um coro distante. */
  const choir = (notes: number[], peak = 0.045, delay = 0) => {
    for (const note of notes) {
      tone(note, delay, 1.1, 2.8, peak);
      tone(note * 1.004, delay, 1.3, 2.8, peak * 0.7, "triangle");
      tone(note * 2.002, delay + 0.2, 1.4, 2.2, peak * 0.25);
    }
  };

  const SOUNDS: Partial<Record<SceneName, () => void>> = {
    intro: () => {
      // A luz se junta: sopro crescente, faíscas e o acorde quando a forma fecha.
      sweep(140, 2600, 0, 2, 1, 0.3);
      for (let i = 0; i < 14; i++)
        tone(
          [587.3, 740, 880, 1174.7, 1480][i % 5],
          0.3 + i * 0.14,
          0.01,
          0.7,
          0.012 + i * 0.002
        );
      tone(73.4, 1.7, 0.5, 3, 0.25);
      choir([146.8, 220, 293.7, 370], 0.055, 1.3);
    },
    book: () => {
      // Páginas virando e um acorde de luz.
      for (const delay of [0.15, 0.42, 0.62])
        sweep(2600, 5200, delay, 0.05, 0.2, 0.16, 0.6);
      [587.3, 740, 880].forEach((note, i) =>
        tone(note, 0.7 + i * 0.14, 0.02, 2, 0.06)
      );
    },
    globe: () => {
      // Grave que sobe, com um sinal para cada continente.
      tone(55, 0, 0.8, 2.2, 0.22).frequency.linearRampToValueAtTime(
        82.4,
        ctx.currentTime + 2
      );
      [659.3, 987.8, 784, 1174.7, 880].forEach((note, i) =>
        tone(note, 0.5 + i * 0.22, 0.01, 0.9, 0.045)
      );
    },
    dove: () => {
      // Labareda e estalos.
      sweep(120, 620, 0, 0.5, 2.8, 0.5, 0.5);
      for (let i = 0; i < 26; i++)
        sweep(
          1500 + Math.random() * 3000,
          900,
          0.3 + Math.random() * 2.8,
          0.004,
          0.03 + Math.random() * 0.05,
          0.06 + Math.random() * 0.16,
          2
        );
      choir([110, 164.8, 220], 0.03);
    },
    city: () => {
      // Luzes da cidade se acendendo.
      [587.3, 659.3, 740, 880, 987.8, 1174.7, 1318.5, 1480].forEach((note, i) =>
        tone(note, 0.1 + i * 0.1, 0.008, 1.1, 0.05)
      );
    },
    temple: () => {
      // Sino: parciais desafinados entre si, duas badaladas.
      for (const delay of [0, 1.7]) {
        const partials = [
          [0.5, 0.11, 4.5],
          [1, 0.15, 3.6],
          [1.19, 0.09, 2.8],
          [1.5, 0.06, 2.2],
          [2, 0.08, 1.8],
          [2.74, 0.04, 1.1],
          [4.07, 0.025, 0.6],
        ];
        for (const [ratio, peak, release] of partials)
          tone(293.7 * ratio, delay, 0.006, release, peak);
      }
    },
    verse: () => choir([130.8, 196, 261.6, 329.6]),
    closing: () => choir([146.8, 220, 293.7, 440]),
  };

  let last: { scene: SceneName | null; at: number } = { scene: null, at: 0 };

  return {
    /** Som da cena que está se formando. */
    enter(scene: SceneName) {
      if (ctx.state !== "running") return;
      // A abertura pode ser pedida duas vezes: pela cena e pela liberação.
      if (scene === last.scene && ctx.currentTime - last.at < 3) return;
      last = { scene, at: ctx.currentTime };
      whoosh();
      SOUNDS[scene]?.();
    },
    /** Onda de choque do clique. */
    impact() {
      if (ctx.state !== "running") return;
      tone(130, 0, 0.008, 0.5, 0.3).frequency.exponentialRampToValueAtTime(
        38,
        ctx.currentTime + 0.4
      );
      sweep(900, 200, 0, 0.01, 0.35, 0.1);
    },
    isRunning: () => ctx.state === "running",
    resume: () => {
      setMediaPlayback(true);
      // Sair da home fecha o áudio e rejeita a liberação que ainda esperava.
      return ctx.resume().catch(() => {});
    },
    suspend: () => {
      setMediaPlayback(false);
      return ctx.suspend();
    },
    close: () => {
      setMediaPlayback(false);
      return ctx.close();
    },
  };
}

export type SceneSounds = ReturnType<typeof createSceneSounds>;
