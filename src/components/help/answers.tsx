"use client";

import { SITE_URL } from "@/lib/seo";

import type { ReactNode } from "react";
import Link from "next/link";
import type { Department, ServiceTime } from "@/data/site";
import type { SiteSettings } from "@/data/siteContent";
import type { Congregation } from "@/lib/firebase/useCongregations";
import {
  currentWeekday,
  findNextService,
  splitTime,
  weekdayOf,
} from "@/lib/nextService";

export type Topic =
  | { kind: "next" | "week" | "congregations" | "departments" }
  | { kind: "where" | "office" }
  | { kind: "congregation" | "department" | "join"; id: string };

export type Option = { label: string; topic: Topic };

/** Tudo vem do painel: mudou lá, muda a resposta. */
export type HelpData = {
  times: ServiceTime[];
  departments: Department[];
  congregations: Congregation[];
  settings: SiteSettings;
  isLoading: boolean;
};

const NEXT: Option = {
  label: "Qual é o próximo culto?",
  topic: { kind: "next" },
};
const WEEK: Option = { label: "Horários dos cultos", topic: { kind: "week" } };
const CONGREGATIONS: Option = {
  label: "Cultos nas congregações",
  topic: { kind: "congregations" },
};
const DEPARTMENTS: Option = {
  label: "Departamentos",
  topic: { kind: "departments" },
};
const WHERE: Option = {
  label: "Onde fica a igreja?",
  topic: { kind: "where" },
};
const OFFICE: Option = {
  label: "Falar com a secretaria",
  topic: { kind: "office" },
};
export const MAIN_OPTIONS = [
  NEXT,
  WEEK,
  CONGREGATIONS,
  DEPARTMENTS,
  WHERE,
  OFFICE,
];

/** "Cong. ALTO DA BOA VISTA" -> "Alto da Boa Vista" */
const congregationName = (name: string) =>
  name
    .replace(/^cong\.?\s*/i, "")
    .toLowerCase()
    .replace(/(^|\s)(?!(?:da|de|do|das|dos|e)\s)(\S)/g, (match) =>
      match.toUpperCase()
    );

/** A Matriz fica de fora: os horários dela são os de "Horários dos cultos". */
const withServices = (items: Congregation[]) =>
  items
    .filter((item) => item.services?.trim() && !/matriz/i.test(item.name))
    .sort(
      (a, b) =>
        (a.sectorOrder ?? 0) - (b.sectorOrder ?? 0) ||
        (a.order ?? 0) - (b.order ?? 0)
    );

/** Perguntas oferecidas depois de cada resposta. */
export function optionsAfter(topic: Topic, data: HelpData): Option[] {
  switch (topic.kind) {
    case "next":
      return [WEEK, WHERE, DEPARTMENTS];
    case "week":
      return [NEXT, CONGREGATIONS, WHERE];
    case "congregations":
      return withServices(data.congregations).map((item) => ({
        label: congregationName(item.name),
        topic: { kind: "congregation", id: item.id },
      }));
    case "congregation":
      return [{ ...CONGREGATIONS, label: "Ver outra congregação" }, OFFICE];
    case "departments":
      return data.departments.map((item) => ({
        label: item.title,
        topic: { kind: "department", id: item.id },
      }));
    case "department":
      return [
        { label: "Como participar?", topic: { kind: "join", id: topic.id } },
        { ...DEPARTMENTS, label: "Ver outro departamento" },
      ];
    case "join":
      return [{ ...DEPARTMENTS, label: "Ver outro departamento" }, WEEK];
    case "where":
      return [WEEK, OFFICE];
    case "office":
      return [WHERE, WEEK];
  }
}

const linkClass =
  "inline-flex min-h-11 items-center font-bold text-ember underline underline-offset-4 hover:text-white";

function MapLink({ address }: { address: string }) {
  return (
    <a
      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
    >
      Abrir no mapa
    </a>
  );
}

function Office({ settings }: { settings: SiteSettings }) {
  const phone = settings.officePhone.replace(/^tel:?\s*/i, "");
  const digits = phone.replace(/\D/g, "");
  return (
    <>
      <p>{settings.officeHours}</p>
      {digits ? (
        <div className="flex flex-col items-start">
          {/* O mesmo número da página de contato. */}
          <a
            href={`https://wa.me/55${digits}`}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Conversar no WhatsApp
          </a>
          <a href={`tel:+55${digits}`} className={linkClass}>
            Ligar para {phone}
          </a>
        </div>
      ) : null}
    </>
  );
}

export function Answer({
  topic,
  askedAt,
  data,
}: {
  topic: Topic;
  askedAt: Date;
  data: HelpData;
}): ReactNode {
  const { settings, times } = data;
  const missing = data.isLoading ? (
    <p>Buscando a informação…</p>
  ) : (
    <>
      <p>Não tenho essa informação agora. A secretaria pode ajudar:</p>
      <Office settings={settings} />
    </>
  );

  switch (topic.kind) {
    case "next": {
      const next = findNextService(times, askedAt);
      if (!next) return missing;
      const isToday =
        weekdayOf(next.day) === currentWeekday(askedAt) &&
        next.remaining < 24 * 60 * 60;
      return (
        <p>
          <strong className="block text-lg text-white">{next.name}</strong>
          {isToday ? "Hoje" : next.day}, às {next.time}, no Templo Matriz.
        </p>
      );
    }
    case "week":
      if (!times.length) return missing;
      return (
        <>
          <p>Estes são os horários do Templo Matriz:</p>
          <dl className="mt-3 space-y-3">
            {times.map((service) => (
              <div key={service.id}>
                <dt className="font-bold text-white">{service.day}</dt>
                {(service.times ?? []).map((entry) => {
                  const [time, name] = splitTime(entry);
                  return (
                    <dd key={entry} className="flex gap-3">
                      <span className="w-11 shrink-0 tabular-nums text-ember">
                        {time}
                      </span>
                      {name}
                    </dd>
                  );
                })}
              </div>
            ))}
          </dl>
        </>
      );
    case "congregations":
      if (!withServices(data.congregations).length) return missing;
      return (
        <p>
          Escolha a congregação para ver os horários. Se a sua não estiver na
          lista, a secretaria informa.
        </p>
      );
    case "congregation": {
      const item = data.congregations.find(({ id }) => id === topic.id);
      if (!item) return missing;
      const address = [item.address, item.number].filter(Boolean).join(", ");
      return (
        <>
          <strong className="block text-lg text-white">
            {congregationName(item.name)}
          </strong>
          <ul className="mt-1 space-y-1">
            {item.services
              ?.split("\n")
              .filter((line) => line.trim())
              .map((line) => (
                <li key={line}>{line.replace(/\s*\|\s*/g, ", ")}</li>
              ))}
          </ul>
          {address ? (
            <>
              <p className="mt-3">
                {[address, item.neighborhood].filter(Boolean).join(" - ")}
              </p>
              <MapLink
                address={[address, item.neighborhood, item.city, item.state]
                  .filter(Boolean)
                  .join(", ")}
              />
            </>
          ) : null}
        </>
      );
    }
    case "departments":
      if (!data.departments.length) return missing;
      return <p>Sobre qual departamento você quer saber?</p>;
    case "department": {
      const item = data.departments.find(({ id }) => id === topic.id);
      if (!item) return missing;
      return (
        <>
          <strong className="block text-lg text-white">{item.title}</strong>
          <p className="mt-1">{item.description}</p>
        </>
      );
    }
    case "join": {
      const item = data.departments.find(({ id }) => id === topic.id);
      return (
        <>
          <p>
            Para participar{item ? ` (${item.title})` : ""}, fale com a
            secretaria ou procure a equipe em um dos cultos.
          </p>
          <div className="mt-3">
            <Office settings={settings} />
          </div>
        </>
      );
    }
    case "where": {
      const address = `${settings.locationAddress1}, ${settings.locationAddress2}`;
      return (
        <>
          <strong className="block text-lg text-white">
            {settings.locationTitle}
          </strong>
          <p>{address}</p>
          <MapLink address={address} />
        </>
      );
    }
    case "office":
      return (
        <>
          <strong className="block text-lg text-white">
            {settings.officeTitle}
          </strong>
          <Office settings={settings} />
          <Link href={process.env.NODE_ENV === "development" ? "/contato" : `${SITE_URL}/contato`} className={linkClass}>
            Ver todos os contatos
          </Link>
        </>
      );
  }
}
