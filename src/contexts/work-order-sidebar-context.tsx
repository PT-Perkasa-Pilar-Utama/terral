"use client";

import { createContext, useContext, useState } from "react";
import type { ReactNode, JSX } from "react";
import type { WorkOrderStatus } from "@terral/shared";
type WorkOrderSidebarContextType = {
  activeStatus: WorkOrderStatus | null;
  setActiveStatus: (status: WorkOrderStatus | null) => void;
};

export const WorkOrderSidebarContext = createContext<WorkOrderSidebarContextType>({
  activeStatus: null,
  setActiveStatus: () => {},
});

export function WorkOrderSidebarProvider({ children }: { children: ReactNode }): JSX.Element {
  const [activeStatus, setActiveStatus] = useState<WorkOrderStatus | null>(null);

  return (
    <WorkOrderSidebarContext.Provider value={{ activeStatus, setActiveStatus }}>
      {children}
    </WorkOrderSidebarContext.Provider>
  );
}

export function useWorkOrderSidebar(): WorkOrderSidebarContextType {
  return useContext(WorkOrderSidebarContext);
}
