"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { ReactNode, JSX } from "react";
import type { WorkOrderStatus } from "@terral/shared";

type ActiveListEntry = {
  refetch: () => void;
  // Done has no badge count, so only lists with a badge follow poll changes.
  syncOnCountChange: boolean;
};

type WorkOrderSidebarContextType = {
  activeStatus: WorkOrderStatus | null;
  setActiveStatus: (status: WorkOrderStatus | null) => void;
  refreshCounts: () => void;
  refetchActiveList: () => void;
  syncActiveList: () => void;
  registerCountsRefresh: (refresh: () => void) => () => void;
  registerActiveList: (refetch: () => void, syncOnCountChange: boolean) => () => void;
};

const noopUnregister = (): void => {};

export const WorkOrderSidebarContext = createContext<WorkOrderSidebarContextType>({
  activeStatus: null,
  setActiveStatus: () => {},
  refreshCounts: () => {},
  refetchActiveList: () => {},
  syncActiveList: () => {},
  registerCountsRefresh: () => noopUnregister,
  registerActiveList: () => noopUnregister,
});

export function WorkOrderSidebarProvider({ children }: { children: ReactNode }): JSX.Element {
  const [activeStatus, setActiveStatus] = useState<WorkOrderStatus | null>(null);

  // Refs, not state: registering must not re-render every context consumer.
  const countsRefreshRef = useRef<(() => void) | null>(null);
  const activeListRef = useRef<ActiveListEntry | null>(null);

  const registerCountsRefresh = useCallback((refresh: () => void): (() => void) => {
    countsRefreshRef.current = refresh;
    return () => {
      if (countsRefreshRef.current === refresh) countsRefreshRef.current = null;
    };
  }, []);

  const registerActiveList = useCallback(
    (refetch: () => void, syncOnCountChange: boolean): (() => void) => {
      const entry: ActiveListEntry = { refetch, syncOnCountChange };
      activeListRef.current = entry;
      return () => {
        // Skip if a newly mounted list already replaced this entry.
        if (activeListRef.current === entry) activeListRef.current = null;
      };
    },
    [],
  );

  const refreshCounts = useCallback((): void => {
    countsRefreshRef.current?.();
  }, []);

  const refetchActiveList = useCallback((): void => {
    activeListRef.current?.refetch();
  }, []);

  const syncActiveList = useCallback((): void => {
    const entry = activeListRef.current;
    if (entry?.syncOnCountChange) entry.refetch();
  }, []);

  return (
    <WorkOrderSidebarContext.Provider
      value={{
        activeStatus,
        setActiveStatus,
        refreshCounts,
        refetchActiveList,
        syncActiveList,
        registerCountsRefresh,
        registerActiveList,
      }}
    >
      {children}
    </WorkOrderSidebarContext.Provider>
  );
}

export function useWorkOrderSidebar(): WorkOrderSidebarContextType {
  return useContext(WorkOrderSidebarContext);
}
