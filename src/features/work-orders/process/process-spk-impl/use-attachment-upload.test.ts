import { describe, it, expect, mock, beforeEach } from "bun:test";
import type { AttachmentCategory } from "@terral/shared";

// Mock React
let stateArray: unknown[] = [];
let stateIndex = 0;

mock.module("react", () => ({
  useState: (initial: unknown) => {
    const currentIndex = stateIndex;
    stateIndex++;

    if (stateArray[currentIndex] === undefined) {
      stateArray[currentIndex] = typeof initial === "function" ? (initial as Function)() : initial;
    }

    const setter = (update: unknown) => {
      let current = stateArray[currentIndex];
      if (typeof update === "function") {
        current = update(current);
      } else {
        current = update;
      }
      stateArray[currentIndex] = current;
    };

    return [stateArray[currentIndex], setter];
  },
  useCallback: (fn: unknown) => fn,
  useRef: (initial: unknown) => ({ current: initial }),
}));

// Mock hooks and APIs
const mockToastError = mock(() => {});
const mockToastSuccess = mock(() => {});

mock.module("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: {
      error: mockToastError,
      success: mockToastSuccess,
    },
  }),
}));

const mockDeleteAttachment = mock(async () => ({ ok: true, data: undefined }));
const mockUploadAttachment = mock(async () => ({ ok: true, data: { id: "new-att-id" } }));

mock.module("../process-spk.api", () => ({
  processSpkApi: {
    deleteAttachment: mockDeleteAttachment,
    uploadAttachment: mockUploadAttachment,
  },
}));

import { useAttachmentUpload } from "./use-attachment-upload";

describe("useAttachmentUpload", () => {
  beforeEach(() => {
    stateArray = [];
    stateIndex = 0;
    mockToastError.mockClear();
    mockToastSuccess.mockClear();
    mockDeleteAttachment.mockClear();
    mockUploadAttachment.mockClear();
  });

  it("removes stale entry from uploadedFiles and sets isDirty on upload failure after a successful delete", async () => {
    // 1. Setup initial state for uploadedFiles (index 0)
    const initialFiles = new Map<AttachmentCategory, unknown[]>();
    initialFiles.set("others", [
      { id: "old-uuid", clientId: "slot-client-id", category: "others", originalName: "old.pdf" },
    ]);
    stateArray[0] = initialFiles;
    stateArray[1] = false; // isUploading
    stateArray[2] = false; // isDirty
    stateArray[3] = ["slot-client-id"]; // othersSlots

    // Mock API: Delete succeeds, Upload fails
    mockDeleteAttachment.mockImplementation(async () => ({ ok: true, data: undefined }));
    mockUploadAttachment.mockImplementation(
      async () =>
        ({
          ok: false,
          error: { message: "Upload failed" },
        }) as unknown as ReturnType<typeof mockUploadAttachment>,
    );

    // Reset stateIndex to 0 so the hook reads from stateArray sequentially
    stateIndex = 0;
    const hook = useAttachmentUpload("wo-uuid");

    const dummyFile = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x01])], "new.pdf", {
      type: "application/pdf",
    });

    await hook.handleFileSelect("others", dummyFile, "slot-client-id");

    // Expect delete to have been called
    expect(mockDeleteAttachment).toHaveBeenCalledWith("wo-uuid", "old-uuid");
    // Expect upload to have been called
    expect(mockUploadAttachment).toHaveBeenCalledWith("wo-uuid", "others", dummyFile);

    // Expect toast error to be shown
    expect(mockToastError).toHaveBeenCalledWith("Upload failed");

    // The stale entry for slot-client-id should have been removed from the map
    const finalFiles = stateArray[0] as Map<AttachmentCategory, { clientId: string }[]>;
    const others = finalFiles.get("others") ?? [];
    expect(others.find((f) => f.clientId === "slot-client-id")).toBeUndefined();

    // isDirty (index 2) should be true
    expect(stateArray[2]).toBe(true);
  });
});
