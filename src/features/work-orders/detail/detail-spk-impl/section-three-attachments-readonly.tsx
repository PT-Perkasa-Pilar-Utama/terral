"use client";

import type { JSX } from "react";
import { FileText, Download } from "lucide-react";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { ATTACHMENT_CATEGORY_LABELS } from "@terral/shared";

export type SectionThreeAttachmentsReadOnlyProps = {
  attachments: WorkOrderDetail["attachments"];
};

const CARD_STYLE =
  "flex flex-col items-center justify-between gap-2 border border-gray-200 bg-white p-4 py-8 aspect-square";

const ACTION_LINK_STYLE =
  "mt-auto flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors";

function FileIcon(): JSX.Element {
  return (
    <div className="border border-gray-200 bg-gray-100 rounded-lg p-2">
      <FileText size={24} strokeWidth={1.5} className="text-neutral-500" />
    </div>
  );
}

function CardLabel({ children }: { children: string }): JSX.Element {
  return (
    <span className="mt-2 text-sm font-semibold text-gray-800 text-center leading-tight">
      {children}
    </span>
  );
}

export function SectionThreeAttachmentsReadOnly({
  attachments,
}: SectionThreeAttachmentsReadOnlyProps): JSX.Element {
  if (attachments.length === 0) {
    return (
      <div className="bg-white p-8 flex items-center justify-center text-gray-500 text-sm">
        Data belum tersedia
      </div>
    );
  }

  return (
    <div className="pt-4 px-6 pb-6 space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {attachments.map((attachment) => (
          <div key={attachment.id} className={CARD_STYLE}>
            <FileIcon />
            <CardLabel>{ATTACHMENT_CATEGORY_LABELS[attachment.category]}</CardLabel>
            <span
              className="text-sm text-gray-400 text-center truncate max-w-full"
              title={attachment.original_name}
            >
              {attachment.original_name}
            </span>

            <a
              href={attachment.download_url}
              target="_blank"
              rel="noopener noreferrer"
              className={ACTION_LINK_STYLE}
            >
              <Download size={14} />
              Download file
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
