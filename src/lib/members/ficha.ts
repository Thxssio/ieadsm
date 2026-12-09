"use client";

import type { PrintMode } from "@/lib/members/card";

type ChildInfo = {
  name?: string;
  cpf?: string;
  observacao?: string;
};

export type FichaMember = {
  id?: string;
  registroTipo?: string;
  registroTipoOutro?: string;
  idInterno?: string;
  cargo?: string;
  congregacao?: string;
  setor?: string;
  name?: string;
  email?: string;
  telefone?: string;
  celular?: string;
  cpf?: string;
  rg?: string;
  tituloEleitor?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
  pai?: string;
  mae?: string;
  cpfPai?: string;
  cpfMae?: string;
  isOrphan?: boolean;
  isOrphanFather?: boolean;
  nacionalidade?: string;
  profissao?: string;
  grauInstrucao?: string;
  sexo?: string;
  dataNascimento?: string;
  naturalidade?: string;
  estadoCivil?: string;
  dtCasamento?: string;
  qtdeFilhos?: string;
  nomeConjuge?: string;
  profissaoConjuge?: string;
  grauInstrucaoConjuge?: string;
  dataNascimentoConjuge?: string;
  cpfConjuge?: string;
  filhos?: ChildInfo[];
  dataConversao?: string;
  batizadoEspiritoSanto?: boolean;
  dataBatismoEspiritoSanto?: string;
  origem?: string;
  informacoes?: string;
  localBatismo?: string;
  dataBatismo?: string;
  recebimento?: string;
  dataRecebimento?: string;
  autorizacao?: boolean;
  photo?: string;
};

const safePhoto = (photo?: string) => {
  if (!photo) return "";
  if (photo.startsWith("http://") || photo.startsWith("https://")) return photo;
  if (!photo.startsWith("/")) return "";
  return encodeURI(photo);
};

const escapeHtml = (input: string) =>
  String(input ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const normalizeCpf = (value?: string) => (value ?? "").replace(/\D/g, "");

const formatCpf = (value?: string) => {
  const normalized = normalizeCpf(value);
  if (normalized.length === 0) return "";
  if (normalized.length <= 3) return normalized;
  if (normalized.length <= 6)
    return `${normalized.slice(0, 3)}.${normalized.slice(3)}`;
  if (normalized.length <= 9)
    return `${normalized.slice(0, 3)}.${normalized.slice(
      3,
      6
    )}.${normalized.slice(6)}`;
  return `${normalized.slice(0, 3)}.${normalized.slice(
    3,
    6
  )}.${normalized.slice(6, 9)}-${normalized.slice(9, 11)}`;
};

const formatDateForPrint = (value?: string) => {
  if (!value) return "";
  if (value.includes("-")) {
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }
  return value;
};

const displayValue = (value?: string) => {
  const cleaned = (value ?? "").trim();
  return cleaned ? escapeHtml(cleaned) : "&nbsp;";
};

const displayDateValue = (value?: string) => {
  const formatted = formatDateForPrint(value);
  return formatted ? escapeHtml(formatted) : "&nbsp;";
};

const displayCpfValue = (value?: string) => {
  const formatted = formatCpf(value);
  return formatted ? escapeHtml(formatted) : "&nbsp;";
};

const displayMultiline = (value?: string) => {
  const cleaned = (value ?? "").trim();
  if (!cleaned) return "&nbsp;";
  return escapeHtml(cleaned).replaceAll("\n", "<br />");
};

export const buildFichaMarkup = (member: FichaMember, title?: string) => {
  const registroTipoLabel =
    member.registroTipo === "Outros"
      ? `Outros${
          member.registroTipoOutro?.trim()
            ? `: ${member.registroTipoOutro.trim()}`
            : ""
        }`
      : member.registroTipo || "Registro";

  const filhos = Array.isArray(member.filhos)
    ? member.filhos
        .map((child) => ({
          name: child.name?.trim() ?? "",
          cpf: child.cpf?.trim() ?? "",
          observacao: child.observacao?.trim() ?? "",
        }))
        .filter((child) => child.name || child.cpf || child.observacao)
    : [];

  const filhosCount =
    member.qtdeFilhos?.trim() || (filhos.length ? String(filhos.length) : "-");
  const rowsToRender = Math.max(filhos.length, 2);
  const childRows = Array.from({ length: rowsToRender })
    .map((_, index) => {
      const child = filhos[index];
      return `
          <tr>
            <td>${child ? displayValue(child.name) : "&nbsp;"}</td>
            <td class="text-center">${
              child ? displayCpfValue(child.cpf) : "&nbsp;"
            }</td>
            <td class="text-center">${
              child ? displayValue(child.observacao) : "&nbsp;"
            }</td>
          </tr>
        `;
    })
    .join("");

  const logoSrc = "/marca/simbolo-escuro.png";
  const photoSrc = safePhoto(member.photo);
  const photoMarkup = photoSrc
    ? `<img src="${escapeHtml(photoSrc)}" alt="Foto do membro" />`
    : `<div class="photo-placeholder">Sem foto</div>`;

  const isSolteiro = member.estadoCivil === "Solteiro(a)";
  const hasChildren = filhos.length > 0 || Boolean(member.qtdeFilhos?.trim());
  const maritalSection = isSolteiro
    ? ""
    : `
        <div class="section-title">Dados Matrimoniais</div>
        <div class="row">
          <div class="field col-3">
            <span class="label">Estado Civil</span>
            <div class="value">${displayValue(member.estadoCivil)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Data Casamento</span>
            <div class="value">${displayDateValue(member.dtCasamento)}</div>
          </div>
          <div class="field col-6">
            <span class="label">Cônjuge</span>
            <div class="value">${displayValue(member.nomeConjuge)}</div>
          </div>
        </div>
        <div class="row">
          <div class="field col-3">
            <span class="label">CPF Cônjuge</span>
            <div class="value">${displayCpfValue(member.cpfConjuge)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Data Nasc. Cônjuge</span>
            <div class="value">${displayDateValue(
              member.dataNascimentoConjuge
            )}</div>
          </div>
          <div class="field col-3">
            <span class="label">Profissão Cônjuge</span>
            <div class="value">${displayValue(member.profissaoConjuge)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Grau Instrução Cônjuge</span>
            <div class="value">${displayValue(
              member.grauInstrucaoConjuge
            )}</div>
          </div>
        </div>
      `;

  const childrenSection = hasChildren
    ? `
        <div class="section-title">Filhos (Quantidade: ${escapeHtml(
          filhosCount
        )})</div>
        <table>
          <thead>
            <tr>
              <th>Nome do Filho(a)</th>
              <th class="text-center">CPF</th>
              <th class="text-center">Observação</th>
            </tr>
          </thead>
          <tbody>
            ${childRows}
          </tbody>
        </table>
      `
    : "";

  const observacoes = member.informacoes?.trim() || "";
  const observacoesSection = observacoes
    ? `
        <div class="section-title">Outras Informações</div>
        <div class="row">
          <div class="field col-12">
            <span class="label">Observações</span>
            <div class="value multiline">${displayMultiline(observacoes)}</div>
          </div>
        </div>
      `
    : "";

  return `
      <div class="page">
        <header>
          <div class="header-brand">
            <img class="logo" src="${escapeHtml(logoSrc)}" alt="Logo" />
            <div class="titles">
              <div class="church">Igreja Evangélica Assembleia de Deus · Santa Maria - RS</div>
              <div class="title">Ficha de Cadastro de Membro</div>
              <div class="subtitle">${escapeHtml(
                title || "Sistema de Gestão Eclesiástica"
              )}</div>
            </div>
          </div>
          <div class="header-side">
            <div class="photo">${photoMarkup}</div>
            <div class="id-chip">ID <strong>${displayValue(
              member.idInterno
            )}</strong></div>
          </div>
        </header>

        <div class="section-title">Dados de Registro</div>
        <div class="row">
          <div class="field col-3">
            <span class="label">ID Interno</span>
            <div class="value">${displayValue(member.idInterno)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Tipo de Registro</span>
            <div class="value">${displayValue(registroTipoLabel)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Congregação</span>
            <div class="value">${displayValue(member.congregacao)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Setor</span>
            <div class="value">${displayValue(member.setor)}</div>
          </div>
        </div>

        <div class="section-title">Dados Pessoais</div>
        <div class="row">
          <div class="field col-8">
            <span class="label">Nome Completo</span>
            <div class="value">${displayValue(member.name)}</div>
          </div>
          <div class="field col-2">
            <span class="label">Sexo</span>
            <div class="value">${displayValue(member.sexo)}</div>
          </div>
          <div class="field col-2">
            <span class="label">Data Nasc.</span>
            <div class="value">${displayDateValue(member.dataNascimento)}</div>
          </div>
        </div>
        <div class="row">
          <div class="field col-3">
            <span class="label">Nacionalidade</span>
            <div class="value">${displayValue(member.nacionalidade)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Naturalidade</span>
            <div class="value">${displayValue(member.naturalidade)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Profissão</span>
            <div class="value">${displayValue(member.profissao)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Grau de Instrução</span>
            <div class="value">${displayValue(member.grauInstrucao)}</div>
          </div>
        </div>

        <div class="section-title">Documentos e Contatos</div>
        <div class="row">
          <div class="field col-3">
            <span class="label">CPF</span>
            <div class="value">${displayCpfValue(member.cpf)}</div>
          </div>
          <div class="field col-3">
            <span class="label">RG</span>
            <div class="value">${displayValue(member.rg)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Título Eleitor</span>
            <div class="value">${displayValue(member.tituloEleitor)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Celular</span>
            <div class="value">${displayValue(member.celular)}</div>
          </div>
        </div>
        <div class="row">
          <div class="field col-6">
            <span class="label">E-mail</span>
            <div class="value">${displayValue(member.email)}</div>
          </div>
          <div class="field col-6">
            <span class="label">Telefone</span>
            <div class="value">${displayValue(member.telefone)}</div>
          </div>
        </div>

        <div class="section-title">Endereço Residencial</div>
        <div class="row">
          <div class="field col-2">
            <span class="label">CEP</span>
            <div class="value">${displayValue(member.cep)}</div>
          </div>
          <div class="field col-8">
            <span class="label">Logradouro</span>
            <div class="value">${displayValue(member.endereco)}</div>
          </div>
          <div class="field col-2">
            <span class="label">Número</span>
            <div class="value">${displayValue(member.numero)}</div>
          </div>
        </div>
        <div class="row">
          <div class="field col-4">
            <span class="label">Complemento</span>
            <div class="value">${displayValue(member.complemento)}</div>
          </div>
          <div class="field col-4">
            <span class="label">Bairro</span>
            <div class="value">${displayValue(member.bairro)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Cidade</span>
            <div class="value">${displayValue(member.cidade)}</div>
          </div>
          <div class="field col-1">
            <span class="label">UF</span>
            <div class="value">${displayValue(member.uf)}</div>
          </div>
        </div>

        <div class="section-title">Filiação</div>
        <div class="row">
          <div class="field col-5">
            <span class="label">Nome do Pai</span>
            <div class="value">${displayValue(member.pai)}</div>
          </div>
          <div class="field col-3">
            <span class="label">CPF Pai</span>
            <div class="value">${displayCpfValue(member.cpfPai)}</div>
          </div>
          <div class="field col-4">
            <span class="label">Órfão de Pai</span>
            <div class="value">
              <div class="checkbox-group">
                <span><span class="check">${
                  member.isOrphanFather ? "X" : ""
                }</span>Sim</span>
                <span><span class="check">${
                  member.isOrphanFather ? "" : "X"
                }</span>Não</span>
              </div>
            </div>
          </div>
        </div>
        <div class="row">
          <div class="field col-5">
            <span class="label">Nome da Mãe</span>
            <div class="value">${displayValue(member.mae)}</div>
          </div>
          <div class="field col-3">
            <span class="label">CPF Mãe</span>
            <div class="value">${displayCpfValue(member.cpfMae)}</div>
          </div>
          <div class="field col-4">
            <span class="label">Órfão de Mãe</span>
            <div class="value">
              <div class="checkbox-group">
                <span><span class="check">${
                  member.isOrphan ? "X" : ""
                }</span>Sim</span>
                <span><span class="check">${
                  member.isOrphan ? "" : "X"
                }</span>Não</span>
              </div>
            </div>
          </div>
        </div>

        <div class="section-title">Dados Eclesiásticos</div>
        <div class="row">
          <div class="field col-3">
            <span class="label">Data Conversão</span>
            <div class="value">${displayDateValue(member.dataConversao)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Data Batismo (Águas)</span>
            <div class="value">${displayDateValue(member.dataBatismo)}</div>
          </div>
          <div class="field col-6">
            <span class="label">Local Batismo</span>
            <div class="value">${displayValue(member.localBatismo)}</div>
          </div>
        </div>
        <div class="row">
          <div class="field col-3">
            <span class="label">Recebimento</span>
            <div class="value">${displayValue(member.recebimento)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Data Recebimento</span>
            <div class="value">${displayDateValue(member.dataRecebimento)}</div>
          </div>
          <div class="field col-3">
            <span class="label">Batismo Espírito Santo</span>
            <div class="value">
              <div class="checkbox-group">
                <span><span class="check">${
                  member.batizadoEspiritoSanto ? "X" : ""
                }</span>Sim</span>
                <span><span class="check">${
                  member.batizadoEspiritoSanto ? "" : "X"
                }</span>Não</span>
              </div>
            </div>
          </div>
          <div class="field col-3">
            <span class="label">Data Batismo Espírito Santo</span>
            <div class="value">${displayDateValue(
              member.dataBatismoEspiritoSanto
            )}</div>
          </div>
        </div>
        <div class="row">
          <div class="field col-12">
            <span class="label">Origem (Igreja anterior)</span>
            <div class="value">${displayValue(member.origem)}</div>
          </div>
        </div>
        ${maritalSection}

        ${childrenSection}

        ${observacoesSection}

        <div class="section-title">Declaração</div>
        <div class="row">
          <div class="field col-12">
            <span class="label">Concordância</span>
            <div class="value">
              <div class="checkbox-group">
                <span><span class="check">${
                  member.autorizacao ? "X" : ""
                }</span>Declaro que li e concordo</span>
              </div>
            </div>
          </div>
        </div>

        <div class="signatures">
          <div class="signature">
            <div class="signature-line"></div>
            <span>Assinatura do membro</span>
          </div>
          <div class="signature">
            <div class="signature-line"></div>
            <span>Secretaria</span>
          </div>
          <div class="signature place">
            <div class="signature-line">Santa Maria, ____/____/________</div>
            <span>Local e data</span>
          </div>
        </div>
        <div class="footer">Ficha emitida em ${escapeHtml(
          new Date().toLocaleDateString("pt-BR")
        )} · Uso interno da secretaria</div>
      </div>
    `;
};

export const buildPrintDocument = (
  pages: string,
  meta: { loginLabel: string; generatedAt: string },
  options?: {
    mode?: PrintMode;
    filename?: string;
    pageSelector?: string;
    toolbar?: boolean;
    title?: string;
  }
) => {
  const mode = options?.mode ?? "print";
  const filename = options?.filename ?? "fichas-cadastro";
  const pageSelector = options?.pageSelector ?? ".page";
  const toolbar = options?.toolbar ?? false;
  const toolbarTitle = options?.title ?? "Ficha do membro";
  const includePdfScripts = mode === "download" || toolbar;
  const downloadScripts = includePdfScripts
    ? `
        <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
      `
    : "";

  const actionScript =
    toolbar
      ? `
          const waitForImages = () => {
            const images = Array.from(document.images || []);
            return Promise.all(
              images.map(
                (img) =>
                  img.complete
                    ? Promise.resolve()
                    : new Promise((resolve) => {
                        img.onload = resolve;
                        img.onerror = resolve;
                      })
              )
            );
          };

          const waitForFonts = async () => {
            if (document.fonts && document.fonts.ready) {
              try {
                await document.fonts.ready;
              } catch {
                // ignore
              }
            }
          };

          const setDesktopMode = (enabled = true) => {
            document.body.classList.toggle("force-desktop", enabled);
          };

          const setToolbarHidden = (hidden = true) => {
            document.body.classList.toggle("hide-toolbar", hidden);
          };

          const waitForLayout = () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => setTimeout(resolve, 60))
            );

          const cleanup = () => {
            setDesktopMode(false);
            setToolbarHidden(false);
          };

          const exportPdf = async () => {
            try {
              const elements = Array.from(document.querySelectorAll("${pageSelector}"));
              if (!elements.length) return;
              const { jsPDF } = window.jspdf || {};
              if (!jsPDF || !window.html2canvas) {
                window.print();
                return;
              }
              const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "p" });
              for (let i = 0; i < elements.length; i += 1) {
                const canvas = await window.html2canvas(elements[i], {
                  scale: 2,
                  useCORS: true,
                  backgroundColor: "#ffffff",
                });
                const imgData = canvas.toDataURL("image/jpeg", 0.92);
                const imgWidth = 210;
                const imgHeight = (canvas.height * imgWidth) / canvas.width;
                const offsetY = Math.max(0, (297 - imgHeight) / 2);
                if (i > 0) pdf.addPage();
                pdf.addImage(imgData, "JPEG", 0, offsetY, imgWidth, imgHeight);
              }
              pdf.save("${filename}.pdf");
            } catch (err) {
              window.print();
            }
          };

          const runDownload = async () => {
            setDesktopMode(true);
            setToolbarHidden(true);
            await waitForLayout();
            await waitForImages();
            await waitForFonts();
            await exportPdf();
            setTimeout(() => cleanup(), 300);
          };

          const runPrint = async () => {
            setDesktopMode(true);
            setToolbarHidden(true);
            await waitForLayout();
            await waitForImages();
            await waitForFonts();
            const finalize = () => cleanup();
            window.onafterprint = () => finalize();
            window.print();
            setTimeout(() => finalize(), 2000);
          };

          const downloadBtn = document.getElementById("toolbar-download");
          const printBtn = document.getElementById("toolbar-print");
          const closeBtn = document.getElementById("toolbar-close");

          if (downloadBtn) {
            downloadBtn.addEventListener("click", () => runDownload());
          }
          if (printBtn) {
            printBtn.addEventListener("click", () => runPrint());
          }
          if (closeBtn) {
            closeBtn.addEventListener("click", () => window.close());
          }
        `
      : mode === "download"
      ? `
          const waitForImages = () => {
            const images = Array.from(document.images || []);
            return Promise.all(
              images.map(
                (img) =>
                  img.complete
                    ? Promise.resolve()
                    : new Promise((resolve) => {
                        img.onload = resolve;
                        img.onerror = resolve;
                      })
              )
            );
          };

          const waitForFonts = async () => {
            if (document.fonts && document.fonts.ready) {
              try {
                await document.fonts.ready;
              } catch {
                // ignore
              }
            }
          };

          const setDesktopMode = (enabled = true) => {
            document.body.classList.toggle("force-desktop", enabled);
          };

          const waitForLayout = () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => setTimeout(resolve, 60))
            );

          const exportPdf = async () => {
            try {
              const elements = Array.from(document.querySelectorAll("${pageSelector}"));
              if (!elements.length) return;
              const { jsPDF } = window.jspdf || {};
              if (!jsPDF || !window.html2canvas) {
                window.print();
                return;
              }
              const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "p" });
              for (let i = 0; i < elements.length; i += 1) {
                const canvas = await window.html2canvas(elements[i], {
                  scale: 2,
                  useCORS: true,
                  backgroundColor: "#ffffff",
                });
                const imgData = canvas.toDataURL("image/jpeg", 0.92);
                const imgWidth = 210;
                const imgHeight = (canvas.height * imgWidth) / canvas.width;
                const offsetY = Math.max(0, (297 - imgHeight) / 2);
                if (i > 0) pdf.addPage();
                pdf.addImage(imgData, "JPEG", 0, offsetY, imgWidth, imgHeight);
              }
              pdf.save("${filename}.pdf");
              setTimeout(() => window.close(), 100);
            } catch (err) {
              window.print();
            }
          };

          let printed = false;
          const triggerExport = () => {
            if (printed) return;
            printed = true;
            setDesktopMode(true);
            setTimeout(() => {
              waitForLayout().then(exportPdf);
            }, 80);
          };
        `
      : `
          const waitForImages = () => {
            const images = Array.from(document.images || []);
            return Promise.all(
              images.map(
                (img) =>
                  img.complete
                    ? Promise.resolve()
                    : new Promise((resolve) => {
                        img.onload = resolve;
                        img.onerror = resolve;
                      })
              )
            );
          };

          const setDesktopMode = (enabled = true) => {
            document.body.classList.toggle("force-desktop", enabled);
          };

          const waitForLayout = () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => setTimeout(resolve, 60))
            );

          let printed = false;
          const triggerPrint = () => {
            if (printed) return;
            printed = true;
            setDesktopMode(true);
            setTimeout(() => {
              waitForLayout().then(() => window.print());
            }, 80);
          };
        `;

  const triggerAction = mode === "download" ? "triggerExport" : "triggerPrint";

  const toolbarMarkup = toolbar
    ? `
        <div class="toolbar">
          <div class="toolbar-title">${escapeHtml(toolbarTitle)}</div>
          <div class="toolbar-actions">
            <button id="toolbar-print" type="button">Imprimir</button>
            <button id="toolbar-download" type="button">Baixar PDF</button>
            <button id="toolbar-close" type="button">Fechar</button>
          </div>
        </div>
      `
    : "";

  return `
    <!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <!-- iPhone: não transformar CPF, RG e telefones em links. -->
        <meta name="format-detection" content="telephone=no, date=no, email=no, address=no" />
        <title>Fichas de Cadastro</title>
        <meta name="pdf-login" content="${escapeHtml(meta.loginLabel)}" />
        <meta name="pdf-generated-at" content="${escapeHtml(meta.generatedAt)}" />
        <meta name="pdf-ip" content="" />
        <meta name="pdf-generated" content="true" />
        <style>
          @import url("https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap");

          :root {
            --ink: #0f172a;
            --brand: #001d47;
            --accent: #3463ad;
            --ember: #ffb061;
            --muted: #64748b;
            --line: #cbd5e1;
            --panel: #f0f4fa;
          }

          /* O Safari do iPhone aumenta sozinho o texto de campos largos. */
          html {
            -webkit-text-size-adjust: 100%;
            text-size-adjust: 100%;
          }

          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          body {
            margin: 0;
            font-family: "Manrope", "Helvetica Neue", sans-serif;
            color: var(--ink);
            background: #e5e7eb;
          }

          .toolbar {
            position: sticky;
            top: 0;
            z-index: 10;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 12px 18px;
            background: #001d47;
            color: #fff;
            font-size: 12px;
            letter-spacing: 0.08em;
            text-transform: uppercase;
          }

          .toolbar-actions {
            display: flex;
            gap: 8px;
            align-items: center;
          }

          .toolbar button {
            border: 1px solid rgba(255, 255, 255, 0.4);
            background: transparent;
            color: #fff;
            font-weight: 600;
            font-size: 11px;
            padding: 6px 12px;
            border-radius: 999px;
            cursor: pointer;
          }

          .toolbar button:hover {
            background: rgba(255, 255, 255, 0.12);
          }

          @page {
            size: A4;
            margin: 6mm;
          }

          .page {
            width: 210mm;
            min-height: 297mm;
            margin: 0 auto;
            padding: 6mm;
            background: #fff;
            box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
            position: relative;
            break-after: page;
            page-break-after: always;
          }

          .page:last-child {
            break-after: auto;
            page-break-after: auto;
          }

          @media (max-width: 1024px) {
            body:not(.force-desktop) .page {
              width: min(210mm, 94vw);
              min-height: auto;
              padding: 16px;
              margin: 16px auto;
            }

            body:not(.force-desktop) header {
              flex-direction: column-reverse;
              align-items: flex-start;
              gap: 12px;
              margin: -16px -16px 12px;
              padding: 16px;
            }

            body:not(.force-desktop) .signatures {
              grid-template-columns: 1fr;
              gap: 10mm;
            }

            body:not(.force-desktop) .photo {
              align-self: center;
              width: 96px;
              height: 128px;
            }
          }

          @media (max-width: 720px) {
            body:not(.force-desktop) .toolbar {
              flex-wrap: wrap;
              gap: 8px;
            }

            body:not(.force-desktop) .row {
              grid-template-columns: repeat(6, minmax(0, 1fr));
              gap: 6px;
            }

            body:not(.force-desktop) .col-1,
            body:not(.force-desktop) .col-2,
            body:not(.force-desktop) .col-3,
            body:not(.force-desktop) .col-4,
            body:not(.force-desktop) .col-5,
            body:not(.force-desktop) .col-6,
            body:not(.force-desktop) .col-8,
            body:not(.force-desktop) .col-9,
            body:not(.force-desktop) .col-12 {
              grid-column: span 6;
            }

            body:not(.force-desktop) .title {
              font-size: 14pt;
            }

            body:not(.force-desktop) .subtitle {
              font-size: 7pt;
            }

            body:not(.force-desktop) .value {
              font-size: 10pt;
            }

            body:not(.force-desktop) .section-title {
              margin-top: 8px;
            }

            body:not(.force-desktop) table {
              display: block;
              width: 100%;
              overflow-x: auto;
            }

            body:not(.force-desktop) th,
            body:not(.force-desktop) td {
              white-space: nowrap;
            }
          }

          @media (max-width: 480px) {
            body:not(.force-desktop) .page {
              padding: 12px;
            }

            body:not(.force-desktop) .photo {
              width: 86px;
              height: 114px;
            }

            body:not(.force-desktop) header {
              margin: -12px -12px 12px;
              padding: 12px;
            }
          }

          @media print {
            .page {
              margin: 0;
              box-shadow: none;
              width: 100%;
              /* Assinaturas no pé da folha (A4 menos as margens). */
              min-height: 268mm;
              break-after: auto;
              page-break-after: auto;
            }
            .toolbar {
              display: none !important;
            }
          }

          .hide-toolbar .toolbar {
            display: none !important;
          }

          .page {
            display: flex;
            flex-direction: column;
            counter-reset: section;
          }

          header {
            display: flex;
            justify-content: space-between;
            align-items: stretch;
            gap: 6mm;
            margin: -6mm -6mm 2mm;
            padding: 3mm 6mm 2.5mm;
            background: linear-gradient(120deg, var(--brand) 0%, #0b3576 70%, #144591 100%);
            color: #fff;
            border-bottom: 1.2mm solid var(--ember);
          }

          .header-brand {
            display: flex;
            gap: 4mm;
            align-items: center;
            min-width: 0;
          }

          .logo {
            width: 14mm;
            height: 14mm;
            flex-shrink: 0;
            border-radius: 50%;
            object-fit: contain;
            padding: 2mm;
            background: #fff;
          }

          .titles {
            display: flex;
            flex-direction: column;
            gap: 1mm;
            min-width: 0;
          }

          .church {
            font-size: 7pt;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #c5d3e9;
          }

          .title {
            font-family: "Space Grotesk", sans-serif;
            font-size: 14pt;
            font-weight: 700;
            line-height: 1.05;
            letter-spacing: -0.01em;
          }

          .subtitle {
            font-size: 8pt;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: var(--ember);
          }

          .header-side {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 2mm;
            flex-shrink: 0;
          }

          .photo {
            width: 18mm;
            height: 23mm;
            border: 0.6mm solid #fff;
            border-radius: 3mm;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            background: #e2e8f0;
          }

          .photo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .photo-placeholder {
            font-size: 7pt;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--muted);
            text-align: center;
            padding: 6px;
          }

          .id-chip {
            padding: 0.8mm 3mm;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.14);
            font-size: 7pt;
            font-weight: 600;
            letter-spacing: 0.08em;
          }

          .id-chip strong {
            font-weight: 800;
          }

          .section-title {
            display: flex;
            align-items: center;
            gap: 2mm;
            margin: 1.6mm 0 0.8mm;
            padding-bottom: 0.6mm;
            border-bottom: 0.3mm solid var(--line);
            font-family: "Space Grotesk", sans-serif;
            text-transform: uppercase;
            font-size: 8pt;
            font-weight: 700;
            letter-spacing: 0.1em;
            color: var(--brand);
          }

          .section-title::before {
            counter-increment: section;
            content: counter(section);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 5.5mm;
            height: 3.8mm;
            border-radius: 1.2mm;
            background: var(--brand);
            color: #fff;
            font-size: 7.5pt;
            letter-spacing: 0.04em;
          }

          .row {
            display: grid;
            grid-template-columns: repeat(12, minmax(0, 1fr));
            column-gap: 3mm;
            row-gap: 1mm;
            margin-bottom: 1mm;
          }

          .col-1 { grid-column: span 1; }
          .col-2 { grid-column: span 2; }
          .col-3 { grid-column: span 3; }
          .col-4 { grid-column: span 4; }
          .col-5 { grid-column: span 5; }
          .col-6 { grid-column: span 6; }
          .col-8 { grid-column: span 8; }
          .col-9 { grid-column: span 9; }
          .col-12 { grid-column: span 12; }

          .field {
            display: flex;
            flex-direction: column;
            gap: 0.3mm;
            min-width: 0;
          }

          .label {
            font-size: 5.8pt;
            line-height: 1.15;
            text-transform: uppercase;
            color: var(--muted);
            font-weight: 700;
            letter-spacing: 0.08em;
          }

          /* Linha de formulário: legível impressa e fácil de completar à mão. */
          .value {
            min-height: 4.4mm;
            padding: 0.3mm 1.4mm;
            border-bottom: 0.3mm solid var(--line);
            background: var(--panel);
            border-radius: 1mm 1mm 0 0;
            font-size: 8.5pt;
            line-height: 1.35;
            font-weight: 600;
            color: var(--ink);
            overflow-wrap: anywhere;
          }

          .value.multiline {
            min-height: 8mm;
            line-height: 1.4;
            font-weight: 500;
          }

          .checkbox-group {
            display: flex;
            gap: 4mm;
            align-items: center;
            flex-wrap: wrap;
            font-size: 8.5pt;
            font-weight: 600;
          }

          .checkbox-group > span {
            display: inline-flex;
            align-items: center;
          }

          .check {
            width: 3.6mm;
            height: 3.6mm;
            border: 0.3mm solid var(--brand);
            border-radius: 0.8mm;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 7pt;
            font-weight: 800;
            margin-right: 1.5mm;
            color: var(--brand);
            background: #fff;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8.5pt;
          }

          th, td {
            border-bottom: 0.3mm solid var(--line);
            padding: 0.9mm 2mm;
          }

          th {
            background: var(--brand);
            color: #fff;
            text-transform: uppercase;
            font-size: 6.5pt;
            letter-spacing: 0.08em;
            text-align: left;
          }

          td {
            font-weight: 600;
          }

          .text-center {
            text-align: center;
          }

          .signatures {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 8mm;
            margin-top: auto;
            padding-top: 4mm;
          }

          .signature {
            display: flex;
            flex-direction: column;
            gap: 1.5mm;
            font-size: 7pt;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--muted);
            text-align: center;
          }

          .signature-line {
            min-height: 5mm;
            border-bottom: 0.3mm solid var(--ink);
            font-size: 8.5pt;
            font-weight: 600;
            letter-spacing: 0;
            text-transform: none;
            color: var(--ink);
          }

          .footer {
            margin-top: 1.5mm;
            padding-top: 0.8mm;
            border-top: 0.3mm solid var(--line);
            font-size: 7pt;
            color: var(--muted);
            text-align: center;
            letter-spacing: 0.04em;
          }

          @media print {
            /* A margem da folha já vem do @page. */
            .page { padding: 0; min-height: 280mm; }
            .section-title { margin-top: 1.2mm; }
            .signatures { padding-top: 2mm; }
            header { margin: 0 0 2mm; border-radius: 2mm; }
            body { background: #fff; }
          }
        </style>
        ${downloadScripts}
      </head>
      <body>
        ${toolbarMarkup}
        <div id="pdf-meta" data-login="${escapeHtml(
          meta.loginLabel
        )}" data-generated-at="${escapeHtml(
          meta.generatedAt
        )}" data-ip="" data-pdf-generated="true" style="display:none"></div>
        ${pages}
        <script>
          ${actionScript}
          if (!${toolbar}) {
            const ipMeta = document.querySelector('meta[name="pdf-ip"]');
            const metaNode = document.getElementById("pdf-meta");
            const setIp = (value) => {
              if (ipMeta) ipMeta.setAttribute("content", value);
              if (metaNode) metaNode.setAttribute("data-ip", value);
            };

            window.onload = () => {
              const waitResources = async () => {
                if (typeof waitForImages === "function") {
                  await waitForImages();
                }
                if (typeof waitForFonts === "function") {
                  await waitForFonts();
                }
              };

              let timeoutId = null;
              const controller = new AbortController();

              timeoutId = setTimeout(() => {
                controller.abort();
                setIp("N/D");
                waitResources().then(${triggerAction});
              }, 1500);

              fetch("https://api.ipify.org?format=json", { signal: controller.signal })
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                  if (data && data.ip) {
                    setIp(data.ip);
                  } else {
                    setIp("N/D");
                  }
                })
                .catch(() => setIp("N/D"))
                .finally(() => {
                  if (timeoutId) clearTimeout(timeoutId);
                  waitResources().then(${triggerAction});
                });
            };

            ${
              mode === "print"
                ? "window.onafterprint = () => setTimeout(() => window.close(), 50);"
                : ""
            }
          }
        </script>
      </body>
    </html>
  `;
};
