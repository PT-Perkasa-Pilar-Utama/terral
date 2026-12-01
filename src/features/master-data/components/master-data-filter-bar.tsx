"use client";

import type { JSX } from "react";
import { Search, Download, Upload, Plus } from "lucide-react";
import { Input } from "@/components/input";
import Button from "@/components/button";
import { useRef } from "react";

export type MasterDataFilterBarProps = {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onImport?: ((file: File) => void) | undefined;
  onExport?: (() => void) | undefined;
  onDownloadTemplate?: (() => void) | undefined;
  onCreateClick: () => void;
  isSubmitting?: boolean | undefined;
  isImporting?: boolean | undefined;
  isExporting?: boolean | undefined;
  isDownloadingTemplate?: boolean | undefined;
  itemName?: string | undefined;
  importLabel?: string | undefined;
  exportLabel?: string | undefined;
  searchPlaceholder?: string | undefined;
  customFilter?: React.ReactNode | undefined;
  searchScope?: React.ReactNode | undefined;
};

export default function MasterDataFilterBar({
  searchQuery,
  setSearchQuery,
  onImport,
  onExport,
  onDownloadTemplate,
  onCreateClick,
  isSubmitting = false,
  isImporting = false,
  isExporting = false,
  isDownloadingTemplate = false,
  itemName = "Data",
  importLabel,
  exportLabel,
  searchPlaceholder = "Cari di sini...",
  customFilter,
  searchScope,
}: MasterDataFilterBarProps): JSX.Element {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onImport) {
      onImport(file);
    }
    // Reset input so the same file can be imported again
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="px-4 sm:px-6 flex flex-col gap-4 mb-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 w-full xl:w-auto flex-1">
          <div data-search-box className="relative w-full sm:max-w-80">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 z-10"
            />
            <Input
              placeholder={searchPlaceholder}
              className={searchScope ? "pl-9 pr-10 w-full" : "pl-9 w-full"}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchScope && (
              <div className="absolute inset-y-0 right-2 flex items-center">{searchScope}</div>
            )}
          </div>
          {customFilter && <div className="w-full sm:w-64">{customFilter}</div>}
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-center gap-3 w-full xl:w-auto">
          {onDownloadTemplate && (
            <Button
              variant="outline"
              onClick={onDownloadTemplate}
              disabled={isSubmitting || isDownloadingTemplate}
              title={isSubmitting || isDownloadingTemplate ? "Sedang memproses" : undefined}
              className="w-full sm:w-auto whitespace-nowrap"
            >
              <Download size={16} />{" "}
              {isDownloadingTemplate ? "Downloading..." : "Download Template"}
            </Button>
          )}

          {onExport && (
            <Button
              variant="outline"
              onClick={onExport}
              disabled={isSubmitting || isExporting}
              className="w-full sm:w-auto whitespace-nowrap"
            >
              <Download size={16} />{" "}
              {isExporting ? "Exporting..." : exportLabel || `Export ${itemName}`}
            </Button>
          )}

          {onImport && (
            <>
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSubmitting || isImporting}
                className="w-full sm:w-auto whitespace-nowrap"
              >
                <Upload size={16} />{" "}
                {isImporting ? "Importing..." : importLabel || `Import ${itemName}`}
              </Button>
            </>
          )}

          <Button
            variant="primary"
            onClick={onCreateClick}
            disabled={isSubmitting}
            className="w-full sm:w-auto whitespace-nowrap"
          >
            <Plus size={16} /> Tambah {itemName}
          </Button>
        </div>
      </div>
    </div>
  );
}
