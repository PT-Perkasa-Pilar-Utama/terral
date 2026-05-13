"use client";

// Presenter for the health monitor. Polls the aggregate endpoint on a fixed
// interval; the per-component endpoints are exposed so a "deep probe" button
// can fire each one individually for latency debugging.
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchAggregateHealth, fetchComponentHealth, fetchServicesProbe } from "./health.api";
import type { AggregateHealthData, ComponentHealthData, ServicesProbeData } from "./health.api";

export type ComponentProbeState = {
  loading: boolean;
  data: ComponentHealthData | null;
  errorMessage: string | null;
  lastCheckedAt: Date | null;
};

const INITIAL_COMPONENT_STATE: ComponentProbeState = {
  loading: false,
  data: null,
  errorMessage: null,
  lastCheckedAt: null,
};

const POLL_INTERVAL_MS = 10_000;

export type HealthPresenter = {
  aggregate: AggregateHealthData | null;
  aggregateError: string | null;
  services: ServicesProbeData | null;
  servicesError: string | null;
  componentProbes: {
    db: ComponentProbeState;
    redis: ComponentProbeState;
    s3: ComponentProbeState;
  };
  loading: boolean;
  lastRefreshedAt: Date | null;
  refresh: () => void;
  probeComponent: (component: "db" | "redis" | "s3") => void;
};

export function useHealthPresenter(): HealthPresenter {
  const [aggregate, setAggregate] = useState<AggregateHealthData | null>(null);
  const [aggregateError, setAggregateError] = useState<string | null>(null);
  const [services, setServices] = useState<ServicesProbeData | null>(null);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [componentProbes, setComponentProbes] = useState<HealthPresenter["componentProbes"]>({
    db: INITIAL_COMPONENT_STATE,
    redis: INITIAL_COMPONENT_STATE,
    s3: INITIAL_COMPONENT_STATE,
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  const aborted = useRef<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    const [aggregateResult, servicesResult] = await Promise.all([
      fetchAggregateHealth(),
      fetchServicesProbe(),
    ]);
    if (aborted.current) return;
    if (aggregateResult.ok) {
      setAggregate(aggregateResult.data);
      setAggregateError(null);
    } else {
      setAggregateError(aggregateResult.error.message);
    }
    if (servicesResult.ok) {
      setServices(servicesResult.data);
      setServicesError(null);
    } else {
      setServicesError(servicesResult.error.message);
    }
    setLastRefreshedAt(new Date());
    setLoading(false);
  }, []);

  const probeComponent = useCallback(async (component: "db" | "redis" | "s3"): Promise<void> => {
    setComponentProbes((prev) => ({
      ...prev,
      [component]: { ...prev[component], loading: true, errorMessage: null },
    }));
    const result = await fetchComponentHealth(component);
    if (aborted.current) return;
    setComponentProbes((prev) => ({
      ...prev,
      [component]: result.ok
        ? {
            loading: false,
            data: result.data,
            errorMessage: null,
            lastCheckedAt: new Date(),
          }
        : {
            loading: false,
            data: null,
            errorMessage: result.error.message,
            lastCheckedAt: new Date(),
          },
    }));
  }, []);

  useEffect(() => {
    aborted.current = false;
    void refresh();
    const id = setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS);
    return () => {
      aborted.current = true;
      clearInterval(id);
    };
  }, [refresh]);

  return {
    aggregate,
    aggregateError,
    services,
    servicesError,
    componentProbes,
    loading,
    lastRefreshedAt,
    refresh: () => {
      void refresh();
    },
    probeComponent: (component) => {
      void probeComponent(component);
    },
  };
}
