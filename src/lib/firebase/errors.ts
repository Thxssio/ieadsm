const WRONG_LOGIN = "E-mail ou senha incorretos. Confira e tente de novo.";
const OFFLINE =
  "Sem conexão com o servidor. Verifique a internet e tente de novo.";

/** Mensagens para os códigos do Firebase e do navegador. */
const MESSAGES: Record<string, string> = {
  // Login
  "auth/invalid-credential": WRONG_LOGIN,
  "auth/invalid-login-credentials": WRONG_LOGIN,
  "auth/wrong-password": WRONG_LOGIN,
  "auth/user-not-found": WRONG_LOGIN,
  "auth/invalid-email":
    "Esse e-mail não parece válido. Confira se digitou certo.",
  "auth/missing-email": "Digite o e-mail.",
  "auth/missing-password": "Digite a senha.",
  "auth/user-disabled":
    "Este acesso foi desativado. Fale com um administrador do site.",
  "auth/too-many-requests":
    "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  "auth/network-request-failed": OFFLINE,
  "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/requires-recent-login":
    "Por segurança, saia e entre de novo antes de trocar a senha.",
  "auth/email-already-in-use": "Já existe um acesso com este e-mail.",
  "auth/email-already-exists": "Já existe um acesso com este e-mail.",
  "auth/invalid-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/user-token-expired": "Sua sessão expirou. Entre de novo.",
  // Banco de dados
  "permission-denied":
    "Você não tem permissão para fazer isso. Se precisar, peça acesso a um administrador.",
  unauthenticated: "Sua sessão expirou. Entre de novo.",
  unavailable: OFFLINE,
  "deadline-exceeded": OFFLINE,
  "resource-exhausted":
    "O limite de uso do site foi atingido. Tente de novo mais tarde.",
  "not-found": "Esse item não existe mais. Atualize a página.",
  // Arquivos
  "storage/unauthorized": "Você não tem permissão para enviar este arquivo.",
  "storage/canceled": "O envio foi cancelado.",
  "storage/retry-limit-exceeded":
    "O envio demorou demais. Verifique a internet e tente de novo.",
  "storage/quota-exceeded":
    "O espaço para arquivos acabou. Fale com um administrador do site.",
  "storage/object-not-found": "Esse arquivo não existe mais.",
  // Câmera (leitor de QR code)
  NotAllowedError:
    "O navegador bloqueou a câmera. Permita o acesso e tente de novo.",
  NotFoundError: "Nenhuma câmera foi encontrada neste aparelho.",
  NotReadableError:
    "A câmera está sendo usada por outro aplicativo. Feche-o e tente de novo.",
};

/**
 * Texto para mostrar a quem usa o site. Erros conhecidos viram uma frase
 * clara; mensagens escritas pelo próprio site (como as da API) passam como
 * estão; o resto, incluindo códigos técnicos em inglês, vira `fallback`.
 */
export function friendlyError(error: unknown, fallback: string): string {
  if (error === null || typeof error !== "object") return fallback;
  const { code, name, message } = error as {
    code?: unknown;
    name?: unknown;
    message?: unknown;
  };
  // Erro com código (Firebase): a mensagem original é técnica e em inglês.
  if (typeof code === "string") return MESSAGES[code] ?? fallback;
  if (typeof name === "string" && name in MESSAGES) return MESSAGES[name];
  // Falha de rede em fetch.
  if (name === "TypeError" && /fetch|network/i.test(String(message)))
    return OFFLINE;
  // `new Error("...")` do próprio site. Erros do Firebase se chamam
  // FirebaseError, e os do JavaScript têm outros nomes (TypeError etc.).
  if (name === "Error" && typeof message === "string" && message.trim())
    return message;
  return fallback;
}
