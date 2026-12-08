"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { BoardMember, Department, ServiceTime } from "@/data/site";
import type { SiteSettings } from "@/data/siteContent";
import type { Congregation } from "@/lib/firebase/useCongregations";

type Content = {
  settings?: Partial<SiteSettings>;
  times?: ServiceTime[];
  departments?: Department[];
  congregations?: Congregation[];
  boardMembers?: BoardMember[];
};

const InitialContentContext = createContext<Content>({});

/** Conteúdo do painel lido no servidor, usado até o navegador se conectar. */
export const useInitialContent = () => useContext(InitialContentContext);

/** Pode ser aninhado: cada página acrescenta só o que ela mostra. */
export function InitialContent({
  children,
  settings,
  times,
  departments,
  congregations,
  boardMembers,
}: Content & { children: ReactNode }) {
  const parent = useInitialContent();
  const value = useMemo(
    () => ({
      settings: settings ?? parent.settings,
      times: times ?? parent.times,
      departments: departments ?? parent.departments,
      congregations: congregations ?? parent.congregations,
      boardMembers: boardMembers ?? parent.boardMembers,
    }),
    [parent, settings, times, departments, congregations, boardMembers]
  );
  return (
    <InitialContentContext.Provider value={value}>
      {children}
    </InitialContentContext.Provider>
  );
}
