"use client";

import type { JSX } from "react";
import { useEffect, useRef } from "react";

type SelectCheckboxProps = {
  label: string;
  checked: boolean;
  onChange: () => void;
  indeterminate?: boolean;
  disabled?: boolean;
};

export function SelectCheckbox({
  label,
  checked,
  onChange,
  indeterminate = false,
  disabled = false,
}: SelectCheckboxProps): JSX.Element {
  const ref = useRef<HTMLInputElement>(null);

  // `indeterminate` exists only as a DOM property, not as an HTML attribute.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-primary align-middle disabled:cursor-not-allowed"
    />
  );
}
