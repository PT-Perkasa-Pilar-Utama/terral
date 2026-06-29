import { useState, useEffect, useCallback, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { editSpkApi } from "../edit-spk.api";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import type { EditFormValues } from "./edit-form-helpers";

export type UseAllowanceAmountProps = {
  workOrder: WorkOrderDetail | null;
  originalValues: EditFormValues | null;
  hasTravelAllowance: boolean;
  originId?: string;
  destinationId?: string;
  vehicleId?: string;
};

export type UseAllowanceAmountReturn = {
  allowanceAmount: number | null;
  isLoadingAllowance: boolean;
  onAllowanceAmountChange: (amount: number) => void;
};

export function useAllowanceAmount({
  workOrder,
  originalValues,
  hasTravelAllowance,
  originId,
  destinationId,
  vehicleId,
}: UseAllowanceAmountProps): UseAllowanceAmountReturn {
  const { toast } = useToast();
  const [allowanceAmount, setAllowanceAmount] = useState<number | null>(null);
  const [isLoadingAllowance, setIsLoadingAllowance] = useState(false);

  // Track if the user explicitly typed an override
  const isManualAmountRef = useRef(false);

  const onAllowanceAmountChange = useCallback((amount: number) => {
    isManualAmountRef.current = true;
    setAllowanceAmount(amount);
  }, []);

  // Update initial amount when workOrder loads, and reset manual flag
  useEffect(() => {
    if (workOrder?.has_travel_allowance) {
      setAllowanceAmount(workOrder.travel_allowance_amount);
      isManualAmountRef.current = false;
    }
  }, [workOrder]);

  useEffect(() => {
    async function fetchAllowance(): Promise<void> {
      if (!hasTravelAllowance || !originId || !destinationId || !vehicleId) {
        if (!hasTravelAllowance) {
          isManualAmountRef.current = false;
          setAllowanceAmount(null);
        }
        return;
      }

      if (isManualAmountRef.current) return; // User explicitly overrode the amount

      // Use existing amount if route/vehicle haven't changed from original SPK
      if (
        workOrder &&
        originalValues &&
        originalValues.has_travel_allowance &&
        originId === originalValues.origin_location_id &&
        destinationId === originalValues.destination_location_id &&
        vehicleId === originalValues.vehicle_id
      ) {
        setAllowanceAmount(workOrder.travel_allowance_amount);
        return;
      }

      setIsLoadingAllowance(true);
      setAllowanceAmount(null);

      const res = await editSpkApi.lookupTravelAllowance(originId, destinationId, vehicleId);
      if (res.ok) {
        setAllowanceAmount(res.data.amount);
      } else {
        toast.error("Uang Jalan tidak ditemukan untuk rute ini");
      }
      setIsLoadingAllowance(false);
    }

    fetchAllowance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasTravelAllowance, originId, destinationId, vehicleId, workOrder, originalValues]);

  return {
    allowanceAmount,
    isLoadingAllowance,
    onAllowanceAmountChange,
  };
}
