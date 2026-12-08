import type { BoardMember, Department, ServiceTime } from "@/data/site";
import type { SiteSettings } from "@/data/siteContent";
import type { Congregation } from "@/lib/firebase/useCongregations";

/**
 * Leitura do conteúdo público do painel no servidor, para as páginas já
 * chegarem preenchidas no HTML. No navegador, os hooks use* seguem atualizando
 * em tempo real.
 */
const REVALIDATE_SECONDS = 300;

type FirestoreValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: FirestoreValue[] };
};
type FirestoreDocument = {
  name: string;
  fields?: Record<string, FirestoreValue>;
};

function decode(value: FirestoreValue): unknown {
  if (value.integerValue !== undefined) return Number(value.integerValue);
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(decode);
  return value.stringValue ?? value.doubleValue ?? value.booleanValue;
}

const fieldsOf = (document: FirestoreDocument) =>
  Object.fromEntries(
    Object.entries(document.fields ?? {})
      .map(([key, value]) => [key, decode(value)] as const)
      // Datas e outros tipos não usados nas páginas ficam de fora.
      .filter(([, value]) => value !== undefined)
  );

async function read<T>(path: string): Promise<T | undefined> {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const database = process.env.NEXT_PUBLIC_FIRESTORE_DATABASE_ID || "ieadsm";
  if (!project) return undefined;
  try {
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${project}/databases/${database}/documents/${path}`,
      {
        next: { revalidate: REVALIDATE_SECONDS },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    // A página segue com o conteúdo padrão e o navegador busca o atual.
    console.warn(`[publicContent] ${path}:`, error);
    return undefined;
  }
}

async function readCollection<T extends { order?: number }>(name: string) {
  const data = await read<{ documents?: FirestoreDocument[] }>(
    `${name}?pageSize=300`
  );
  if (!data?.documents?.length) return undefined;
  return data.documents
    .map(
      (document) =>
        ({
          ...fieldsOf(document),
          id: document.name.split("/").at(-1),
        }) as unknown as T
    )
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Como o orderBy("order") dos hooks: documentos sem ordem ficam de fora. */
async function readOrdered<T extends { order?: number }>(name: string) {
  const items = await readCollection<T>(name);
  return items?.filter((item) => item.order !== undefined);
}

export const getDepartments = () => readOrdered<Department>("departments");
export const getBoardMembers = () => readOrdered<BoardMember>("boardMembers");
export const getCongregations = () =>
  readCollection<Congregation>("congregations");
export const getServiceTimes = async () =>
  (await readOrdered<ServiceTime>("serviceTimes"))?.map((item, index) => ({
    ...item,
    id: index + 1,
  }));

export async function getSiteSettings() {
  const document = await read<FirestoreDocument>("settings/site");
  return document ? (fieldsOf(document) as Partial<SiteSettings>) : undefined;
}

/** Configurações sem os textos longos, que só as páginas institucionais usam. */
export async function getCommonSettings() {
  const settings = await getSiteSettings();
  if (!settings) return undefined;
  const {
    presidentMessage: _message,
    institutionalHistoryContent: _history,
    institutionalAdvisoryContent: _advisory,
    institutionalSectorsContent: _sectors,
    ...common
  } = settings;
  return common;
}
