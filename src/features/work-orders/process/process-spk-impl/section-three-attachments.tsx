"use client";

import type { JSX } from "react";
import { useRef } from "react";
import { FileText, Upload, CirclePlus, Loader2, X } from "lucide-react";
import type { AttachmentCategory } from "@terral/shared";
import { MANDATORY_ATTACHMENT_CATEGORIES, ATTACHMENT_CATEGORY_LABELS } from "@terral/shared";
import type { UploadedFile } from "./use-attachment-upload";

export type SectionThreeAttachmentsProps = {
  uploadedFiles: ReadonlyMap<AttachmentCategory, UploadedFile[]>;
  isUploading: boolean;
  othersSlots: string[];
  onFileSelectAction: (
    category: AttachmentCategory,
    file: File,
    clientId?: string,
  ) => Promise<void>;
  onDeleteOthersFileAction: (attachmentId: string, clientId: string) => Promise<void>;
  onAddOthersCardAction: () => void;
  isEditDoneMode?: boolean;
};

const CARD_STYLE =
  "flex flex-col items-center justify-between gap-2 border border-gray-200 bg-white p-4 py-8 aspect-square";

const ACTION_BUTTON_STYLE =
  "mt-auto flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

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

function CardFileName({ name }: { name: string | null }): JSX.Element {
  return (
    <span className="text-sm text-gray-400 text-center truncate max-w-full">
      {name ?? "No file uploaded"}
    </span>
  );
}

function MandatoryCard({
  category,
  label,
  files,
  isUploading,
  onFileSelect,
}: {
  category: AttachmentCategory;
  label: string;
  files: UploadedFile[];
  isUploading: boolean;
  onFileSelect: (category: AttachmentCategory, file: File) => Promise<void>;
}): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasFile = files.length > 0;
  const fileName = hasFile ? (files[0]?.originalName ?? null) : null;

  const handleClick = (): void => {
    inputRef.current?.click();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(category, file);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={CARD_STYLE}>
      <FileIcon />
      <CardLabel>{label}</CardLabel>
      <CardFileName name={fileName} />

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleChange}
        disabled={isUploading}
      />

      <button
        type="button"
        onClick={handleClick}
        disabled={isUploading}
        className={ACTION_BUTTON_STYLE}
      >
        {isUploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
        {hasFile ? "Ganti file" : "Pilih file"}
      </button>
    </div>
  );
}

function OthersCard({
  clientId,
  file,
  isUploading,
  onFileSelect,
  onDeleteFile,
}: {
  clientId: string;
  file: UploadedFile | null;
  isUploading: boolean;
  onFileSelect: (category: AttachmentCategory, file: File, clientId?: string) => Promise<void>;
  onDeleteFile: (attachmentId: string, clientId: string) => Promise<void>;
}): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = (): void => {
    inputRef.current?.click();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const selected = e.target.files?.[0];
    if (selected) {
      onFileSelect("others", selected, clientId);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={CARD_STYLE}>
      <FileIcon />
      <CardLabel>{ATTACHMENT_CATEGORY_LABELS.others}</CardLabel>

      {file ? (
        <div className="flex items-center gap-1 max-w-full">
          <span className="text-sm text-gray-400 truncate">{file.originalName}</span>
          <button
            type="button"
            onClick={() => onDeleteFile(file.id, clientId)}
            className="text-red-400 hover:text-red-600 transition-colors shrink-0 cursor-pointer"
            title="Hapus file"
          >
            <X size={12} />
          </button>
        </div>
      ) : (
        <CardFileName name={null} />
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleChange}
        disabled={isUploading}
      />

      <button
        type="button"
        onClick={handleClick}
        disabled={isUploading}
        className={ACTION_BUTTON_STYLE}
      >
        {isUploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
        {file ? "Ganti file" : "Pilih file"}
      </button>
    </div>
  );
}

function AddCard({ onClick, disabled }: { onClick: () => void; disabled: boolean }): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${CARD_STYLE} justify-center! cursor-pointer hover:bg-gray-50 transition-colors border-dashed disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      <div className="border border-gray-200 bg-gray-100 rounded-full p-6">
        <CirclePlus size={32} strokeWidth={1.5} className="text-gray-500" />
      </div>
    </button>
  );
}

export function SectionThreeAttachments({
  uploadedFiles,
  isUploading,
  othersSlots,
  onFileSelectAction,
  onDeleteOthersFileAction,
  onAddOthersCardAction,
  isEditDoneMode = false,
}: SectionThreeAttachmentsProps): JSX.Element {
  return (
    <div className="pt-4 px-6 space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {MANDATORY_ATTACHMENT_CATEGORIES.map((category) => {
          const files = uploadedFiles.get(category) ?? [];
          return (
            <MandatoryCard
              key={category}
              category={category}
              label={ATTACHMENT_CATEGORY_LABELS[category]}
              files={files}
              isUploading={isUploading}
              onFileSelect={onFileSelectAction}
            />
          );
        })}

        {othersSlots.map((slotClientId) => {
          const file =
            uploadedFiles.get("others")?.find((f) => f.clientId === slotClientId) ?? null;

          // In edit_done mode, hide empty 'others' slots
          if (isEditDoneMode && !file) return null;

          return (
            <OthersCard
              key={slotClientId}
              clientId={slotClientId}
              file={file}
              isUploading={isUploading}
              onFileSelect={onFileSelectAction}
              onDeleteFile={onDeleteOthersFileAction}
            />
          );
        })}

        {!isEditDoneMode && <AddCard onClick={onAddOthersCardAction} disabled={isUploading} />}
      </div>
    </div>
  );
}
