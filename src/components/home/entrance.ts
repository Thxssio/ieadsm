export const MUTED_KEY = "ieadsm:som-desligado";
const ENTERED_KEY = "ieadsm:entrou";
const WAIT_MS = 9000;

/**
 * Roda antes da primeira pintura (app/layout.tsx) e decide se a home abre com a
 * tela de entrada, que existe porque o navegador só libera som após um clique.
 * Ela aparece uma vez por visita e some sozinha se ninguém clicar. Não aparece
 * em links diretos (#, ?), com som desligado ou com movimento reduzido.
 */
export const ENTRANCE_SCRIPT = `(function(){try{
var d=document.documentElement;
if(location.pathname!=="/"||location.hash||location.search)return;
if(sessionStorage.getItem("${ENTERED_KEY}")||localStorage.getItem("${MUTED_KEY}")==="1")return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
d.dataset.entrada="";
setTimeout(function(){delete d.dataset.entrada},${WAIT_MS});
}catch(e){}})()`;

export const isWaitingEntrance = () =>
  "entrada" in document.documentElement.dataset;

export function enterSite() {
  delete document.documentElement.dataset.entrada;
  try {
    sessionStorage.setItem(ENTERED_KEY, "1");
  } catch {
    // Armazenamento bloqueado: a tela volta na próxima abertura.
  }
}
