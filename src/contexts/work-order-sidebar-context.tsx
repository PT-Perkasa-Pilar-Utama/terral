"use client";

import { createContext, useContext, useState } from "react";
import type { ReactNode, JSX } from "react";

type WorkOrderSidebarContextType = {
  activeStatus: string | null;
  setActiveStatus: (status: string | null) => void;
};

export const WorkOrderSidebarContext = createContext<WorkOrderSidebarContextType>({
  activeStatus: null,
  setActiveStatus: () => {},
});

export function WorkOrderSidebarProvider({ children }: { children: ReactNode }): JSX.Element {
  const [activeStatus, setActiveStatus] = useState<string | null>(null);

  return (
    <WorkOrderSidebarContext.Provider value={{ activeStatus, setActiveStatus }}>
      {children}
    </WorkOrderSidebarContext.Provider>
  );
}

export function useWorkOrderSidebar(): WorkOrderSidebarContextType {
  return useContext(WorkOrderSidebarContext);
}
