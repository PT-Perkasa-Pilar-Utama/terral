"use client";

import { useState, useCallback, useRef } from "react";
import type { AttachmentCategory } from "@terral/shared";
import { MANDATORY_ATTACHMENT_CATEGORIES } from "@terral/shared";
import { useToast } from "@/hooks/use-toast";
import { processSpkApi } from "../process-spk.api";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPE = "application/pdf";

export type UploadedFile = {
  id: string;
  clientId: string;
  category: AttachmentCategory;
  originalName: string;
};

export type AttachmentUploadReturn = {
  uploadedFiles: ReadonlyMap<AttachmentCategory, UploadedFile[]>;
  isUploading: boolean;
  isDirty: boolean;
  allMandatoryUploaded: boolean;
  othersSlots: string[];
  handleFileSelect: (category: AttachmentCategory, file: File, clientId?: string) => Promise<void>;
  handleDeleteOthersFile: (attachmentId: string, clientId: string) => Promise<void>;
  handleAddOthersCard: () => void;
  resetAttachments: (attachments: WorkOrderDetail["attachments"]) => void;
};

export function useAttachmentUpload(workOrderId: string): AttachmentUploadReturn {
  const { toast } = useToast();
  const [uploadedFiles, setUploadedFiles] = useState<Map<AttachmentCategory, UploadedFile[]>>(
    () => new Map(),
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [othersSlots, setOthersSlots] = useState<string[]>(() => [crypto.randomUUID()]);

  // Prevent double-click race conditions
  const uploadLock = useRef(false);

  const allMandatoryUploaded = MANDATORY_ATTACHMENT_CATEGORIES.every((cat) => {
    const files = uploadedFiles.get(cat);
    return files !== undefined && files.length > 0;
  });

  const handleFileSelect = useCallback(
    async (category: AttachmentCategory, file: File, clientId?: string) => {
      if (uploadLock.current) return;

      if (file.type !== ALLOWED_MIME_TYPE) {
        toast.error("File harus memiliki format PDF");
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        toast.error("File Maksimal memiliki ukuran 5 MB");
        return;
      }

      uploadLock.current = true;
      setIsUploading(true);

      if (category === "others" && clientId) {
        const existing = uploadedFiles.get("others") ?? [];
        const match = existing.find((f) => f.clientId === clientId);
        if (match) {
          const deleteResult = await processSpkApi.deleteAttachment(workOrderId, match.id);
          if (!deleteResult.ok) {
            toast.error("Gagal mengganti berkas lama");
            setIsUploading(false);
            uploadLock.current = false;
            return;
          }
        }
      }

      const result = await processSpkApi.uploadAttachment(workOrderId, category, file);

      if (result.ok) {
        // Use the user-selected file.name for display
        const assignedClientId = clientId ?? crypto.randomUUID();
        const uploaded: UploadedFile = {
          id: result.data.id,
          clientId: assignedClientId,
          category,
          originalName: file.name,
        };

        setUploadedFiles((prev) => {
          const next = new Map(prev);
          if (category === "others") {
            const existing = next.get("others") ?? [];
            // If this slot already had a file, replace it
            const filtered = existing.filter((f) => f.clientId !== assignedClientId);
            next.set("others", [...filtered, uploaded]);
          } else {
            next.set(category, [uploaded]);
          }
          return next;
        });

        setIsDirty(true);
        toast.success(`File "${file.name}" berhasil diupload`);
      } else {
        toast.error(result.error.message);
        if (category === "others" && clientId) {
          setUploadedFiles((prev) => {
            const next = new Map(prev);
            const existing = next.get("others") ?? [];
            next.set(
              "others",
              existing.filter((f) => f.clientId !== clientId),
            );
            return next;
          });
          setIsDirty(true);
        }
      }

      setIsUploading(false);
      uploadLock.current = false;
    },
    [workOrderId, toast, uploadedFiles],
  );

  const handleDeleteOthersFile = useCallback(
    async (attachmentId: string, clientId: string) => {
      const result = await processSpkApi.deleteAttachment(workOrderId, attachmentId);

      if (result.ok) {
        setUploadedFiles((prev) => {
          const next = new Map(prev);
          const existing = next.get("others") ?? [];
          next.set(
            "others",
            existing.filter((f) => f.clientId !== clientId),
          );
          return next;
        });

        setOthersSlots((prev) => {
          if (prev.length <= 1) return prev; // keep at least 1 slot
          return prev.filter((id) => id !== clientId);
        });

        setIsDirty(true);
        toast.success("File berhasil dihapus");
      } else {
        toast.error(result.error.message);
      }
    },
    [workOrderId, toast],
  );

  const handleAddOthersCard = useCallback(() => {
    setOthersSlots((prev) => [...prev, crypto.randomUUID()]);
  }, []);

  const resetAttachments = useCallback((attachments: WorkOrderDetail["attachments"]) => {
    const nextMap = new Map<AttachmentCategory, UploadedFile[]>();
    const newOthersSlots: string[] = [];

    for (const att of attachments) {
      const existing = nextMap.get(att.category as AttachmentCategory) ?? [];
      const clientId = crypto.randomUUID();
      const uploaded: UploadedFile = {
        id: att.id,
        clientId,
        category: att.category as AttachmentCategory,
        originalName: att.original_name,
      };

      nextMap.set(att.category as AttachmentCategory, [...existing, uploaded]);

      if (att.category === "others") {
        newOthersSlots.push(clientId);
      }
    }

    if (newOthersSlots.length === 0) {
      newOthersSlots.push(crypto.randomUUID());
    }

    setUploadedFiles(nextMap);
    setOthersSlots(newOthersSlots);
    setIsDirty(false);
  }, []);

  return {
    uploadedFiles,
    isUploading,
    isDirty,
    allMandatoryUploaded,
    othersSlots,
    handleFileSelect,
    handleDeleteOthersFile,
    handleAddOthersCard,
    resetAttachments,
  };
}
