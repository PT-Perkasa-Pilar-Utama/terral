"use client";

import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  MAX_STORED_NOTIFICATIONS,
  readNotifications,
  saveNotifications,
} from "@/lib/local-notifications";
import type {
  AppNotification,
  NotificationDetail,
  NotificationType,
} from "@/lib/local-notifications";

export type NewNotification = {
  title: string;
  body: string;
  type: NotificationType;
  details?: NotificationDetail[];
};

type NotificationContextType = {
  notifications: AppNotification[];
  unreadCount: number;
  addNotification: (input: NewNotification) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
};

// `ownerId` records whose notifications `items` holds. Persisting is only
// allowed when it matches the signed-in user, so a not-yet-hydrated or
// previous user's state can never overwrite another user's stored data.
type State = { ownerId: string | null; items: AppNotification[] };

type Action =
  | { type: "hydrate"; ownerId: string | null; items: AppNotification[] }
  | { type: "add"; item: AppNotification }
  | { type: "mark_read"; id: string }
  | { type: "mark_all_read" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { ownerId: action.ownerId, items: action.items };
    case "add":
      if (state.ownerId === null) return state;
      return {
        ...state,
        items: [action.item, ...state.items].slice(0, MAX_STORED_NOTIFICATIONS),
      };
    case "mark_read":
      return {
        ...state,
        items: state.items.map((n) => (n.id === action.id ? { ...n, isRead: true } : n)),
      };
    case "mark_all_read":
      return { ...state, items: state.items.map((n) => ({ ...n, isRead: true })) };
  }
}

// crypto.randomUUID is unavailable on non-secure origins (plain http on an
// intranet IP), so fall back instead of crashing.
function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, dispatch] = useReducer(reducer, { ownerId: null, items: [] });

  // SSR-safe: state starts empty and is hydrated from localStorage once the
  // user is known. Re-runs on account switch.
  useEffect(() => {
    dispatch({
      type: "hydrate",
      ownerId: userId,
      items: userId === null ? [] : readNotifications(userId),
    });
  }, [userId]);

  useEffect(() => {
    if (state.ownerId === null || state.ownerId !== userId) return;
    saveNotifications(state.ownerId, state.items);
  }, [state, userId]);

  const addNotification = useCallback((input: NewNotification): void => {
    const item: AppNotification = {
      id: createId(),
      title: input.title,
      body: input.body,
      type: input.type,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    if (input.details !== undefined) {
      item.details = input.details;
    }
    dispatch({ type: "add", item });
  }, []);

  const markAsRead = useCallback((id: string): void => dispatch({ type: "mark_read", id }), []);
  const markAllAsRead = useCallback((): void => dispatch({ type: "mark_all_read" }), []);

  const unreadCount = useMemo(() => state.items.filter((n) => !n.isRead).length, [state.items]);

  const value = useMemo(
    () => ({
      notifications: state.items,
      unreadCount,
      addNotification,
      markAsRead,
      markAllAsRead,
    }),
    [state.items, unreadCount, addNotification, markAsRead, markAllAsRead],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextType {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}
