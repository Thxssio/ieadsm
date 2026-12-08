// Largura média de uma maiúscula em .display, em relação ao corpo da letra.
const LETTER_WIDTH = 0.84;

/** Corpo de letra, em vw, para o texto ocupar `width`% da tela em uma linha. */
export const fitText = (text: string, width: number) =>
  width / (Math.max(text.length, 1) * LETTER_WIDTH);

/** O mesmo, mas quebrando o texto: cabe a palavra mais longa. */
export const fitWord = (text: string, width: number) =>
  Math.min(...text.split(/\s+/).map((word) => fitText(word, width)));
