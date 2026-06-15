"use client";

import type { JSX } from "react";
import { formatDisplayDateIndo } from "@/lib/utils";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

export type SectionTwoVolumeReadOnlyProps = {
  volume: NonNullable<WorkOrderDetail["volume"]>;
};

function ReadOnlyCell({
  value,
  className = "",
}: {
  value: number | string;
  className?: string;
}): JSX.Element {
  return <span className={`text-gray-900 tabular-nums ${className}`}>{value}</span>;
}

const DECIMAL_PRECISION = 2;

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function deriveDensityM3(volume: NonNullable<WorkOrderDetail["volume"]>): number {
  if (volume.loading_volume_tons <= 0) return 0;
  return roundTo(
    volume.density * (volume.loading_volume_m3 / volume.loading_volume_tons),
    DECIMAL_PRECISION,
  );
}

export function SectionTwoVolumeReadOnly({ volume }: SectionTwoVolumeReadOnlyProps): JSX.Element {
  const densityM3 = deriveDensityM3(volume);

  return (
    <div className="pt-4 space-y-6">
      <div className="overflow-x-auto">
        <div className="border-y border-gray-200 overflow-hidden min-w-175">
          <table className="w-full min-w-175 text-xs md:text-sm text-left table-fixed">
            <tbody className="divide-y divide-gray-200">
              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600 w-1/3">Tanggal Selesai</td>
                <td className="px-6 py-3 w-1/3 text-gray-900">
                  {formatDisplayDateIndo(volume.completion_date)}
                </td>
                <td className="px-6 py-3 w-1/3 bg-white"></td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Unit Satuan Angkut</td>
                <td className="px-6 py-3 text-gray-600">Tonase (Ton)</td>
                <td className="px-6 py-3 text-gray-600">Kubikasi (M3)</td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Density</td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={volume.density} />
                </td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={densityM3} />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Volume Loading</td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={volume.loading_volume_tons} />
                </td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={volume.loading_volume_m3} />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Volume Unloading</td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={volume.unloading_volume_tons} />
                </td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={volume.unloading_volume_m3} />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Selisih Volume</td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={volume.volume_difference_tons} className="font-semibold" />
                </td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={volume.volume_difference_m3} className="font-semibold" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
