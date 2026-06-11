import type { AutocompleteFetcher } from "@/components/forms/use-autocomplete";

export type AuditLog = {
  id: string;
  module: string;
  entity_type: string;
  entity_id: string;
  record_label: string;
  action: string;
  field_changed: string;
  field_label: string;
  old_value: string;
  new_value: string;
  user: { id: string; name: string; username: string };
  ip_address: string;
  created_at: string;
};

export type RecordOption = {
  record_id: string;
  work_order_number: string;
  display_number: string | null;
  change_count: number;
  last_changed_at: string;
};

// Mapped shape consumed by the Record ID AutocompleteField (AC-14.02): `id` is
// the value submitted to the list filter, `name` is the dropdown label.
export type RecordOptionItem = {
  id: string;
  name: string;
};

export type AuditFilters = {
  module: string;
  action: string;
  record_id: string;
  date_from: string;
  date_to: string;
  user_id: string;
};

export type AuditMeta = {
  page: number;
  limit: number;
  total: number;
};

export type AuditTrailState = {
  logs: AuditLog[];
  isLoading: boolean;
  isExporting: boolean;
  error: string | null;
  exportError: string | null;
  filters: AuditFilters;
  meta: AuditMeta;
  displayTotalCount: number;
};

export type AuditTrailActions = {
  onFilterChange: (key: keyof AuditFilters, value: string) => void;
  onExportExcel: () => void;
  onSort: (column: string) => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  searchRecordOptions: AutocompleteFetcher<RecordOptionItem>;
};

export type AuditTrailViewProps = AuditTrailState & AuditTrailActions;
