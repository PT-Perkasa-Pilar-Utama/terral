"use client";

import type { JSX, ReactNode } from "react";
import { PencilLine, Check, Lock } from "lucide-react";

export type EditableFieldProps = {
  /** Whether this specific field is currently in edit mode. */
  isEditing: boolean;
  /** Whether the current user's role permits editing this field. */
  canEdit: boolean;
  /** Callback to toggle edit mode on/off (pencil ↔ check). */
  onToggleEditAction: () => void;
  /** Tooltip shown when the field is locked (canEdit = false). */
  lockedReason?: string;
  /** Whether the edit button should be visually disabled (e.g. another field is currently being edited). */
  disabledEditButton?: boolean;
  /** The form field to render inside this wrapper. */
  children: ReactNode;
};

/**
 * EditableField implements the pencil-per-field unlock pattern.
 * Note: To prevent accidental edits on critical fields, we require an explicit unlock action (pencil click)
 * before a field becomes editable. Unauthorized users see a locked state to provide clear visual feedback
 * on role-matrix restrictions.
 */
export function EditableField({
  isEditing,
  canEdit,
  onToggleEditAction,
  lockedReason,
  disabledEditButton,
  children,
}: EditableFieldProps): JSX.Element {
  // Note: We use a lock icon instead of hiding the button entirely so users understand
  // they lack permissions, rather than thinking the feature is broken.
  if (!canEdit) {
    return (
      <div className="flex items-start sm:items-center gap-2 w-full">
        <div className="flex-1 min-w-0">{children}</div>
        <button
          type="button"
          disabled
          className="shrink-0 border rounded p-2 text-gray-300 border-gray-200 bg-gray-50 cursor-not-allowed relative mt-6 sm:mt-0"
          title={lockedReason ?? "Field ini tidak dapat diedit"}
        >
          <Lock size={16} />
        </button>
      </div>
    );
  }

  let buttonClass = "shrink-0 border rounded p-2 transition-colors cursor-pointer ";
  let buttonTitle = "Edit field ini";

  if (isEditing) {
    buttonClass += "text-white bg-blue-600 hover:bg-blue-700";
    buttonTitle = "Konfirmasi perubahan";
  } else if (disabledEditButton) {
    buttonClass += "text-gray-400 border-gray-200 bg-gray-50 cursor-not-allowed opacity-60";
    buttonTitle = "Selesaikan edit pada field lain terlebih dahulu";
  } else {
    buttonClass += "text-gray-800 border-gray-300 hover:bg-gray-100";
  }

  // Note: The check icon serves as a clear confirmation step, ensuring users review
  // their changes before locking the field again.
  return (
    <div className="flex items-start sm:items-center gap-2 w-full">
      <div className="flex-1 min-w-0">{children}</div>
      <button
        type="button"
        onClick={onToggleEditAction}
        disabled={disabledEditButton && !isEditing}
        className={`${buttonClass} mt-6 sm:mt-0`}
        title={buttonTitle}
      >
        {isEditing ? <Check size={16} /> : <PencilLine size={16} />}
      </button>
    </div>
  );
}
