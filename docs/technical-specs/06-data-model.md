# 6. Data Model

All identifiers (tables, columns, enum values) are English. Business labels that appear on the UI remain Bahasa Indonesia and are held in view strings, not in the schema. Example: the column is `order_date`, the label in the UI is `"Tanggal Order"`.

Every table has `id uuid PRIMARY KEY DEFAULT gen_random_uuid()` unless stated otherwise. Timestamps use `timestamp with time zone` in UTC. Calendar dates use `date`. Nullable columns are marked; all others are `NOT NULL`.

## 6.1 Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ WORK_ORDERS : "created_by / updated_by"
    USERS ||--o{ AUDIT_LOGS : "actor"
    CUSTOMERS ||--o{ WORK_ORDERS : "customer_id"
    MATERIALS ||--o{ WORK_ORDERS : "material_id"
    LOCATIONS ||--o{ WORK_ORDERS : "origin"
    LOCATIONS ||--o{ WORK_ORDERS : "destination"
    SUPPLIERS ||--o{ VEHICLES : "supplier_id"
    CATEGORIES ||--o{ VEHICLES : "vehicle_category_id"
    CATEGORIES ||--o{ TRAVEL_ALLOWANCE_RATES : "vehicle_category_id"
    CATEGORIES ||--o{ SUPPLIERS : "category_id"
    CATEGORIES ||--o{ CUSTOMERS : "category_id"
    CATEGORIES ||--o{ MATERIALS : "category_id"
    VEHICLES ||--o{ WORK_ORDERS : "vehicle_id"
    DRIVERS ||--o{ WORK_ORDERS : "driver_id"
    TRAVEL_ALLOWANCE_RATES ||--o{ WORK_ORDERS : "lookup source"
    WORK_ORDERS ||--|| WORK_ORDER_VOLUMES : "1:1"
    WORK_ORDERS ||--o{ WORK_ORDER_ATTACHMENTS : "has attachments"
    WORK_ORDERS ||--o{ VOUCHERS : "primary + additional"
    VOUCHERS ||--o{ VOUCHER_REDEMPTIONS : "redeemed"

    USERS {
        uuid id PK
        string name
        string username
        string password_hash
        string role
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    SUPPLIERS {
        uuid id PK
        string code
        string name
        string inisial
        uuid category_id FK
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    CATEGORIES {
        uuid id PK
        string type
        string name
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    CUSTOMERS {
        uuid id PK
        string code
        string name
        uuid category_id FK
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    MATERIALS {
        uuid id PK
        string code
        string name
        uuid category_id FK
        string default_unit
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    LOCATIONS {
        uuid id PK
        string code
        string name
        string type
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    VEHICLES {
        uuid id PK
        string plate_number
        string vehicle_type
        uuid vehicle_category_id FK
        integer length
        integer width
        integer height
        numeric volume
        uuid supplier_id FK
        string capacity
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    DRIVERS {
        uuid id PK
        string code
        string name
        string id_card_number
        string driver_license_number
        string phone
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    TRAVEL_ALLOWANCE_RATES {
        uuid id PK
        uuid origin_location_id FK
        uuid destination_location_id FK
        uuid vehicle_category_id FK
        numeric amount
        string currency
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    WORK_ORDERS {
        uuid id PK
        string work_order_number
        string display_number
        date order_date
        string order_type
        uuid customer_id FK
        uuid material_id FK
        uuid origin_location_id FK
        uuid destination_location_id FK
        string vehicle_type
        uuid vehicle_id FK
        uuid driver_id FK
        string delivery_note_number
        string delivery_order_number
        boolean has_travel_allowance
        numeric travel_allowance_amount
        string status
        uuid created_by FK
        uuid updated_by FK
        timestamp created_at
        timestamp updated_at
        timestamp submitted_at
        timestamp completed_at
    }
    WORK_ORDER_VOLUMES {
        uuid id PK
        uuid work_order_id FK
        date completion_date
        string volume_unit
        numeric density_tons
        numeric density_m3
        numeric loading_volume_tons
        numeric unloading_volume_tons
        numeric loading_volume_m3
        numeric unloading_volume_m3
        numeric volume_difference_tons
        numeric volume_difference_m3
        timestamp created_at
        timestamp updated_at
    }
    WORK_ORDER_ATTACHMENTS {
        uuid id PK
        uuid work_order_id FK
        string category
        string original_name
        string stored_key
        string mime_type
        bigint size_bytes
        boolean is_current
        int version
        uuid uploaded_by FK
        timestamp uploaded_at
    }
    VOUCHERS {
        uuid id PK
        uuid work_order_id FK
        string type
        numeric amount
        string qr_token
        string status
        int reprint_count
        uuid issued_by FK
        timestamp issued_at
        timestamp invalidated_at
        timestamp redeemed_at
    }
    VOUCHER_REDEMPTIONS {
        uuid id PK
        uuid voucher_id FK
        uuid work_order_id FK
        string qr_token_used
        uuid redeemed_by FK
        timestamp redeemed_at
        string source_ip
    }
    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        string module
        string entity_type
        uuid entity_id
        string action
        jsonb before_state
        jsonb after_state
        string ip_address
        timestamp created_at
    }
    WORK_ORDER_DAILY_COUNTERS {
        date counter_date PK
        int next_number
    }
```

## 6.2 Table Definitions with Example Values

### USERS

| Column          | Type         | Nullable | Description                                                         | Example                                |
| --------------- | ------------ | -------- | ------------------------------------------------------------------- | -------------------------------------- |
| `id`            | uuid         | No       | Primary key                                                         | `8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001` |
| `name`          | varchar(255) | No       | Display name in UI                                                  | `Asep Suraep`                          |
| `username`      | varchar(100) | No       | Unique login handle. UI label: `"Username"`.                        | `asep.suraep`                          |
| `password_hash` | varchar(255) | No       | bcrypt hash via `Bun.password`. Never returned in any API response. | `$2b$12$...`                           |
| `role`          | varchar(50)  | No       | One of: `fieldman_1`, `fieldman_2`, `super_admin`, `cashier`        | `fieldman_1`                           |
| `is_active`     | boolean      | No       | Soft-delete flag. `false` blocks login.                             | `true`                                 |
| `created_at`    | timestamptz  | No       | Record creation time                                                | `2026-01-05 08:00:00+07`               |
| `updated_at`    | timestamptz  | No       | Last update time                                                    | `2026-01-05 08:00:00+07`               |

### SUPPLIERS (UI label: `"Pemasok"`)

| Column        | Type         | Nullable | Description                                       | Example                                |
| ------------- | ------------ | -------- | ------------------------------------------------- | -------------------------------------- |
| `id`          | uuid         | No       | Primary key                                       | `8c5a4e10-2c8b-4a01-9a0d-1d2f00000001` |
| `code`        | varchar(20)  | No       | Unique supplier code (`SUPPxxxx`)                 | `SUPP0001`                             |
| `name`        | varchar(255) | No       | Display name. Unique (`DUPLICATE_SUPPLIER_NAME`). | `BUKIT MUTIARA INDONESIA, PT`          |
| `inisial`     | varchar(50)  | No       | Abbreviated display name used on SPK print        | `BMI`                                  |
| `category_id` | uuid FK      | No       | References `categories.id` (type=`supplier`)      | `c0a14e10-...`                         |
| `is_active`   | boolean      | No       | Soft-delete flag                                  | `true`                                 |
| `created_at`  | timestamptz  | No       |                                                   | `2026-01-05 08:00:00+07`               |
| `updated_at`  | timestamptz  | No       |                                                   | `2026-01-05 08:00:00+07`               |

### CATEGORIES (UI label: `"Manajemen Kategori"`)

Generic category value lists shared across master-data resources. `suppliers`, `customers`, and `materials` reference it via a `category_id` foreign key (resolved from the category name on write, joined back to the name on read, so the HTTP contract still exposes `category` as a name string). `vehicles` and `travel_allowance_rates` reference its `type=vehicle` rows via `vehicle_category_id` — the former dedicated `vehicle_categories` table was merged into this one. Table + seed land in Sprint 3 (TL prep); read endpoint in BE-S3-15; full CRUD in Sprint 4 (BE-S4-07).

| Column       | Type        | Nullable | Description                                               | Example                                |
| ------------ | ----------- | -------- | --------------------------------------------------------- | -------------------------------------- |
| `id`         | uuid        | No       | Primary key                                               | `c0a14e10-2c8b-4a01-9a0d-1d2f00000001` |
| `type`       | varchar(20) | No       | `supplier` / `customer` / `material` / `vehicle` / `unit` | `customer`                             |
| `name`       | varchar(50) | No       | Category name, unique per `type`                          | `PERUSAHAAN`                           |
| `is_active`  | boolean     | No       | Soft-delete flag                                          | `true`                                 |
| `created_at` | timestamptz | No       |                                                           | `2026-01-05 08:00:00+07`               |
| `updated_at` | timestamptz | No       |                                                           | `2026-01-05 08:00:00+07`               |

### CUSTOMERS (UI label: `"Pelanggan"`)

| Column        | Type         | Nullable | Description                                  | Example                                |
| ------------- | ------------ | -------- | -------------------------------------------- | -------------------------------------- |
| `id`          | uuid         | No       | Primary key                                  | `cd1a4e10-2c8b-4a01-9a0d-1d2f00000001` |
| `code`        | varchar(20)  | No       | Unique customer code (`CUSTxxxx`)            | `CUST0009`                             |
| `name`        | varchar(255) | No       | Display name, used in autocomplete           | `PIONIR BETON INDUSTRI, PT`            |
| `category_id` | uuid FK      | No       | References `categories.id` (type=`customer`) | `c0a14e10-...`                         |
| `is_active`   | boolean      | No       | Soft-delete flag                             | `true`                                 |
| `created_at`  | timestamptz  | No       |                                              | `2026-01-05 08:00:00+07`               |
| `updated_at`  | timestamptz  | No       |                                              | `2026-01-05 08:00:00+07`               |

### MATERIALS (UI label: `"Material"`)

| Column         | Type         | Nullable | Description                                  | Example                                |
| -------------- | ------------ | -------- | -------------------------------------------- | -------------------------------------- |
| `id`           | uuid         | No       | Primary key                                  | `ab1c4e10-2c8b-4a01-9a0d-1d2f00001001` |
| `code`         | varchar(20)  | No       | Unique material code (`[SRC]-[NNN]`)         | `BMI-001`                              |
| `name`         | varchar(255) | No       | Display name                                 | `ABU BATU 0-5 MM EX BMI`               |
| `category_id`  | uuid FK      | No       | References `categories.id` (type=`material`) | `c0a14e10-...`                         |
| `default_unit` | varchar(10)  | No       | `ton` or `m3`                                | `ton`                                  |
| `is_active`    | boolean      | No       |                                              | `true`                                 |
| `created_at`   | timestamptz  | No       |                                              | `2026-01-05 08:00:00+07`               |
| `updated_at`   | timestamptz  | No       |                                              | `2026-01-05 08:00:00+07`               |

### LOCATIONS (UI label: `"Lokasi"`)

| Column       | Type         | Nullable | Description                                       | Example                                |
| ------------ | ------------ | -------- | ------------------------------------------------- | -------------------------------------- |
| `id`         | uuid         | No       | Primary key                                       | `d2a4e10f-2c8b-4a01-9a0d-1d2f00002001` |
| `code`       | varchar(20)  | No       | Unique location code with type prefix             | `PBI-PL12`                             |
| `name`       | varchar(255) | No       | Display name. Unique (`DUPLICATE_LOCATION_NAME`). | `PLANT PBI SERPONG`                    |
| `type`       | varchar(20)  | No       | `origin`, `destination`, or `bidirectional`       | `bidirectional`                        |
| `is_active`  | boolean      | No       |                                                   | `true`                                 |
| `created_at` | timestamptz  | No       |                                                   | `2026-01-05 08:00:00+07`               |
| `updated_at` | timestamptz  | No       |                                                   | `2026-01-05 08:00:00+07`               |

Location Code Type Identifiers (middle code in the pattern `<SOURCE>-<TYPE><COUNTER>`):

- `PL` -> Batching Plant (e.g. `PBI-PL12`)
- `QR` -> Quarry (e.g. `BMI-QR01`)
- `SP` -> Stockpile (e.g. `BDS-SP01`)
- `TB` -> Toko Bangunan / Building Shop (e.g. `BAJS-TB01`)

### VEHICLES (UI label: `"Kendaraan"`)

| Column                | Type        | Nullable | Description                                        | Example                                |
| --------------------- | ----------- | -------- | -------------------------------------------------- | -------------------------------------- |
| `id`                  | uuid        | No       | Primary key                                        | `e3a4e10f-2c8b-4a01-9a0d-1d2f00003001` |
| `plate_number`        | varchar(20) | No       | Unique. UI label: `"Nopol Kendaraan"`.             | `B 9567 SYL`                           |
| `vehicle_type`        | varchar(20) | No       | `internal` or `external`. UI: `"Jenis Kendaraan"`. | `internal`                             |
| `vehicle_category_id` | uuid FK     | No       | References `categories.id` (type=`vehicle`).       | `9a5a4e10-...`                         |
| `length`              | integer     | Yes      | Vehicle length in cm                               | `640`                                  |
| `width`               | integer     | Yes      | Vehicle width in cm                                | `235`                                  |
| `height`              | integer     | Yes      | Vehicle height in cm                               | `170`                                  |
| `volume`              | numeric     | Yes      | Volume in m3                                       | `25.560`                               |
| `supplier_id`         | uuid FK     | Yes      | References `suppliers.id` (external only)          | `8c5a4e10-...`                         |
| `capacity`            | varchar(50) | Yes      | Human-readable capacity note                       | `12 ton`                               |
| `is_active`           | boolean     | No       |                                                    | `true`                                 |
| `created_at`          | timestamptz | No       |                                                    | `2026-01-05 08:00:00+07`               |
| `updated_at`          | timestamptz | No       |                                                    | `2026-01-05 08:00:00+07`               |

Vehicle Categories: `DTT GENJO`, `DTT GEARBOX`, `DTT BU`, `DT CDD`, `DT ENGKEL`.
For internal vehicles, the physical dimensions (Length, Width, Height) in centimeters are maintained in master data to calculate the volume capacity ($Volume = (P \times L \times T) / 1,000,000$).

### DRIVERS (UI label: `"Sopir"`)

| Column                  | Type         | Nullable | Description                                                         | Example                                |
| ----------------------- | ------------ | -------- | ------------------------------------------------------------------- | -------------------------------------- |
| `id`                    | uuid         | No       | Primary key                                                         | `f4a4e10f-2c8b-4a01-9a0d-1d2f00004001` |
| `code`                  | varchar(20)  | No       | Unique driver ID code (`9xxx`)                                      | `9001`                                 |
| `name`                  | varchar(255) | No       | Display name, unique (`DUPLICATE_DRIVER_NAME`). UI: `"Nama Sopir"`. | `BABAN FIRMANSYAH`                     |
| `id_card_number`        | varchar(30)  | Yes      | Indonesian national identity number                                 | `3201011234567890`                     |
| `driver_license_number` | varchar(30)  | Yes      | Driver license number                                               | `B-0011223344`                         |
| `phone`                 | varchar(20)  | Yes      | Mobile phone                                                        | `0812-0000-0000`                       |
| `is_active`             | boolean      | No       |                                                                     | `true`                                 |
| `created_at`            | timestamptz  | No       |                                                                     | `2026-01-05 08:00:00+07`               |
| `updated_at`            | timestamptz  | No       |                                                                     | `2026-01-05 08:00:00+07`               |

### TRAVEL_ALLOWANCE_RATES (UI label: `"Uang Jalan"`)

| Column                    | Type          | Nullable | Description                                 | Example                                    |
| ------------------------- | ------------- | -------- | ------------------------------------------- | ------------------------------------------ |
| `id`                      | uuid          | No       | Primary key                                 | `aabbe10f-2c8b-4a01-9a0d-1d2f00005001`     |
| `origin_location_id`      | uuid FK       | No       | References `locations.id`                   | `d2a4e10f-...` (Q BUKIT MUTIARA INDONESIA) |
| `destination_location_id` | uuid FK       | No       | References `locations.id`                   | `d2a4e10f-...` (PLANT PBI JATIASIH)        |
| `vehicle_category_id`     | uuid FK       | No       | References `categories.id` (type=`vehicle`) | `9a5a4e10-...`                             |
| `amount`                  | numeric(15,2) | No       | Travel allowance for this pair              | `750000.00`                                |
| `currency`                | varchar(10)   | No       | Default `IDR`                               | `IDR`                                      |
| `is_active`               | boolean       | No       |                                             | `true`                                     |
| `created_at`              | timestamptz   | No       |                                             | `2026-01-05 08:00:00+07`                   |
| `updated_at`              | timestamptz   | No       |                                             | `2026-01-05 08:00:00+07`                   |

Unique constraint: `(origin_location_id, destination_location_id, vehicle_category_id)` where `is_active = true`.

### WORK_ORDERS (UI label: `"SPK"`)

| Column                    | Type          | Nullable | Description                                                                                                         | Example                                |
| ------------------------- | ------------- | -------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `id`                      | uuid          | No       | Primary key                                                                                                         | `11112222-3333-4444-5555-666677770017` |
| `work_order_number`       | varchar(20)   | No       | Auto-generated. Format `YYMMDD-XXXX`. Unique. UI label: `"No. SPK"`. AC-01.12.                                      | `260110-0017`                          |
| `display_number`          | varchar(40)   | Yes      | Set on transition to `done`. Format `<OT>.<VT>.<work_order_number>`. AC-09.09.                                      | `TM.INT.260110-0017`                   |
| `order_date`              | date          | No       | UI label: `"Tanggal Order"`. Default today. AC-01.14.                                                               | `2026-01-10`                           |
| `order_type`              | varchar(30)   | No       | `trucking_only` or `trucking_material`. UI label: `"Jenis Order"`. AC-01.01.                                        | `trucking_material`                    |
| `customer_id`             | uuid FK       | No       | UI label: `"Nama Pelanggan"`.                                                                                       | `cd1a4e10-...`                         |
| `material_id`             | uuid FK       | Yes      | UI label: `"Nama Material"`. Mandatory when `order_type = 'trucking_material'`. AC-01.17, AC-01.18.                 | `ab1c4e10-...`                         |
| `origin_location_id`      | uuid FK       | No       | UI label: `"Lokasi Asal"`.                                                                                          | `d2a4e10f-...`                         |
| `destination_location_id` | uuid FK       | No       | UI label: `"Lokasi Tujuan"`.                                                                                        | `d2a4e10f-...`                         |
| `vehicle_type`            | varchar(20)   | No       | `internal` or `external`. UI label: `"Jenis Kendaraan"`.                                                            | `internal`                             |
| `vehicle_id`              | uuid FK       | No       | UI label: `"Nopol Kendaraan"`.                                                                                      | `e3a4e10f-...`                         |
| `driver_id`               | uuid FK       | No       | UI label: `"Nama Sopir"`.                                                                                           | `f4a4e10f-...`                         |
| `delivery_note_number`    | varchar(50)   | No       | UI label: `"No. Surat Jalan"`. Unique across all work orders. AC-01.19.                                             | `2600018`                              |
| `delivery_order_number`   | varchar(50)   | Yes      | UI label: `"Nomor DO"`. Unique when present. Mandatory when `order_type = 'trucking_material'`. AC-01.18, AC-01.20. | `260006`                               |
| `has_travel_allowance`    | boolean       | No       | UI label: `"Uang Jalan Dimuka"` checkbox. AC-01.01, AC-03.01.                                                       | `true`                                 |
| `travel_allowance_amount` | numeric(15,2) | No       | Auto-filled from `travel_allowance_rates`. `0` when checkbox is unchecked. AC-03.01, AC-03.04.                      | `500000.00`                            |
| `status`                  | varchar(20)   | No       | `ongoing`, `ready_to_process`, `done`. AC-06.01, AC-09.06.                                                          | `ongoing`                              |
| `created_by`              | uuid FK       | No       | User who created the work order                                                                                     | `8b3d1a24-...`                         |
| `updated_by`              | uuid FK       | No       | Last updater                                                                                                        | `8b3d1a24-...`                         |
| `created_at`              | timestamptz   | No       | UI label: `"Created Date"`. AC-01.15.                                                                               | `2026-01-10 09:15:00+07`               |
| `updated_at`              | timestamptz   | No       | UI label: `"Updated Date"`. Null-visible until first edit. AC-01.16.                                                | `2026-01-10 09:15:00+07`               |
| `submitted_at`            | timestamptz   | Yes      | Set on `ongoing -> ready_to_process`. AC-06.01.                                                                     | `null`                                 |
| `completed_at`            | timestamptz   | Yes      | Set on `ready_to_process -> done`. AC-09.06.                                                                        | `null`                                 |

Indexes:

- `ux_work_orders_number` UNIQUE on `work_order_number`
- `ux_work_orders_delivery_note` UNIQUE on `delivery_note_number`
- `ux_work_orders_delivery_order` UNIQUE on `delivery_order_number` where `delivery_order_number IS NOT NULL`
- `ix_work_orders_status_created_at` on `(status, created_at DESC)` for list pagination
- `ix_work_orders_status_order_date` on `(status, order_date)` for the reporting scans (`done` only, filtered by the Tanggal-SPK date window). See [13-reporting-strategy.md](13-reporting-strategy.md).

### WORK_ORDER_VOLUMES (UI: Section II "Detail SPK 2")

One row per work order, written when Fieldman 2 completes Section II (AC-08.02).

| Column                   | Type          | Nullable | Description                                                                      | Example                  |
| ------------------------ | ------------- | -------- | -------------------------------------------------------------------------------- | ------------------------ |
| `id`                     | uuid          | No       | Primary key                                                                      | `22223333-...`           |
| `work_order_id`          | uuid FK       | No       | Unique. References `work_orders.id`.                                             | `11112222-...`           |
| `completion_date`        | date          | No       | UI label: `"Tanggal Selesai"`. AC-08.02.                                         | `2026-01-11`             |
| `volume_unit`            | varchar(10)   | No       | `ton` or `m3`. UI label: `"Unit Satuan Angkut"`.                                 | `ton`                    |
| `density_tons`           | numeric(6,3)  | No       | Density ratio, Tonase side. UI label: `"Density"` (Tonase column). AC-08.03.     | `1.400`                  |
| `density_m3`             | numeric(6,3)  | No       | Density ratio, Kubikasi side. UI label: `"Density"` (Kubikasi column). AC-08.03. | `1.000`                  |
| `loading_volume_tons`    | numeric(10,3) | No       | UI label: `"Volume Loading"` (Tonase column).                                    | `35.000`                 |
| `unloading_volume_tons`  | numeric(10,3) | No       | UI label: `"Volume Unloading"` (Tonase column).                                  | `34.000`                 |
| `loading_volume_m3`      | numeric(10,3) | No       | Computed `loading_volume_tons * density_m3 / density_tons`. AC-08.03.            | `25.000`                 |
| `unloading_volume_m3`    | numeric(10,3) | No       | Computed `unloading_volume_tons * density_m3 / density_tons`. AC-08.04.          | `24.286`                 |
| `volume_difference_tons` | numeric(10,3) | No       | `unloading_volume_tons - loading_volume_tons`. AC-08.05.                         | `-1.000`                 |
| `volume_difference_m3`   | numeric(10,3) | No       | `volume_difference_tons * density_m3 / density_tons`. AC-08.05.                  | `-0.714`                 |
| `created_at`             | timestamptz   | No       |                                                                                  | `2026-01-11 16:00:00+07` |
| `updated_at`             | timestamptz   | No       |                                                                                  | `2026-01-11 16:00:00+07` |

### WORK_ORDER_ATTACHMENTS (UI: Section III "Lampiran SPK")

| Column          | Type         | Nullable | Description                                                                                                                             | Example                               |
| --------------- | ------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `id`            | uuid         | No       | Primary key                                                                                                                             | `33334444-...`                        |
| `work_order_id` | uuid FK      | No       | References `work_orders.id`                                                                                                             | `11112222-...`                        |
| `category`      | varchar(50)  | No       | One of: `company_delivery_note`, `origin_delivery_note`, `origin_sales_note`, `destination_receipt_note`, `others`. AC-08.06, AC-09.01. | `company_delivery_note`               |
| `original_name` | varchar(255) | No       | Filename submitted by the user                                                                                                          | `surat_jalan_perusahaan.pdf`          |
| `stored_key`    | varchar(500) | No       | S3 object key under the env prefix                                                                                                      | `prod/work-orders/260110-0017/...pdf` |
| `mime_type`     | varchar(127) | No       |                                                                                                                                         | `application/pdf`                     |
| `size_bytes`    | bigint       | No       | File size                                                                                                                               | `2048576`                             |
| `is_current`    | boolean      | No       | `true` for the active version within the `(work_order_id, category, original_name)` tuple                                               | `true`                                |
| `version`       | int          | No       | Starts at `1`. Increments on re-upload of the same `(category, original_name)` combination.                                             | `1`                                   |
| `uploaded_by`   | uuid FK      | No       | User who uploaded                                                                                                                       | `9c5d1a24-...` (Fieldman 2)           |
| `uploaded_at`   | timestamptz  | No       |                                                                                                                                         | `2026-01-11 16:15:00+07`              |

Category labels in the UI:

| `category`                 | UI label                                |
| -------------------------- | --------------------------------------- |
| `company_delivery_note`    | `"Surat Jalan Perusahaan"`              |
| `origin_delivery_note`     | `"Surat Jalan Asal (Quarry)"`           |
| `origin_sales_note`        | `"Surat Penjualan Asal (Quarry)"`       |
| `destination_receipt_note` | `"Surat Penerimaan Tujuan (Pelanggan)"` |
| `others`                   | `"Lain-Lain"`                           |

Indexes: `ix_work_order_attachments_current` on `(work_order_id, category, is_current)` where `is_current = true`.

### VOUCHERS (UI label: `"Voucher Uang Jalan"`)

| Column           | Type          | Nullable | Description                                                                                                                   | Example                  |
| ---------------- | ------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `id`             | uuid          | No       | Primary key                                                                                                                   | `44445555-...`           |
| `work_order_id`  | uuid FK       | No       | References `work_orders.id`                                                                                                   | `11112222-...`           |
| `type`           | varchar(20)   | No       | `primary` (`"Uang Jalan Dimuka"`) or `additional` (`"Uang Jalan Tambahan"`). AC-04.02, AC-05.\*, AC-12.01.                    | `primary`                |
| `amount`         | numeric(15,2) | No       | Voucher face value                                                                                                            | `500000.00`              |
| `qr_token`       | varchar(255)  | No       | Signed HMAC token embedded in the QR image                                                                                    | `v1.eyJ2...`             |
| `status`         | varchar(20)   | No       | `active`, `invalidated` (superseded when QR-relevant fields changed), `redeemed`                                              | `active`                 |
| `reprint_count`  | int           | No       | Increments on every reprint (simple reprint just increments count; QR only changes when QR-relevant fields change). AC-26.02. | `0`                      |
| `issued_by`      | uuid FK       | No       | Issuer (Fieldman 1 for `primary`; Super Admin for `additional`). AC-05.01.                                                    | `8b3d1a24-...`           |
| `issued_at`      | timestamptz   | No       |                                                                                                                               | `2026-01-10 09:15:00+07` |
| `invalidated_at` | timestamptz   | Yes      | Set when QR-relevant fields change and QR token is refreshed. Simple reprint does NOT set this. See AC-26.02.                 | `null`                   |
| `redeemed_at`    | timestamptz   | Yes      | Set on redemption                                                                                                             | `null`                   |

Unique constraint: `ux_vouchers_active_per_type` on `(work_order_id, type)` where `status = 'active'`. At most one active voucher of each type per work order.

### VOUCHER_REDEMPTIONS

Append-only. Backs both `"Riwayat Pencairan"` views: per-SPK from Detail SPK (AC-11.06, AC-12.03, AC-12.05) and the Cashier global list with totals (AC-28.01, AC-28.02). `"Diterima Oleh"` (driver name) is derived by joining `work_order_id` to the SPK's `driver`; `"Dicairkan Oleh"` is `redeemed_by` -> `users.name`.

| Column          | Type         | Nullable | Description                                                                                                                | Example                  |
| --------------- | ------------ | -------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `id`            | uuid         | No       | Primary key                                                                                                                | `55556666-...`           |
| `voucher_id`    | uuid FK      | No       | References `vouchers.id`                                                                                                   | `44445555-...`           |
| `work_order_id` | uuid FK      | No       | Denormalized for fast per-SPK lookups                                                                                      | `11112222-...`           |
| `qr_token_used` | varchar(255) | No       | The exact token that was redeemed                                                                                          | `v1.eyJ2...`             |
| `redeemed_by`   | uuid FK      | Yes      | References `users.id` — the `cashier` who scanned and redeemed (US-29). Null only for legacy anonymous QR-scan redemptions | `77778888-...`           |
| `redeemed_at`   | timestamptz  | No       |                                                                                                                            | `2026-01-10 10:00:00+07` |
| `source_ip`     | varchar(45)  | Yes      | Redemption origin IP (v4 or v6)                                                                                            | `203.0.113.42`           |

### AUDIT_LOGS

Append-only. Database role used by the app has `INSERT, SELECT` only on this table.

| Column         | Type        | Nullable | Description                                                                                                                                                                      | Example                              |
| -------------- | ----------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `id`           | uuid        | No       | Primary key                                                                                                                                                                      | `66667777-...`                       |
| `user_id`      | uuid FK     | No       | Actor                                                                                                                                                                            | `9c5d1a24-...`                       |
| `module`       | varchar(50) | No       | Service label for filter                                                                                                                                                         | `work_orders`                        |
| `entity_type`  | varchar(50) | No       | Table name in singular form                                                                                                                                                      | `work_order`                         |
| `entity_id`    | uuid        | No       | Changed row id                                                                                                                                                                   | `11112222-...`                       |
| `action`       | varchar(50) | No       | `create`, `update`, `delete`, `submit`, `process`, `reprint_voucher`, `redeem_voucher`, `add_additional_allowance`, `audit_export`, `report_export`, `import`, `login`, `logout` | `update`                             |
| `before_state` | jsonb       | Yes      | Changed fields before write. `null` for create.                                                                                                                                  | `{"destination_location_id": "..."}` |
| `after_state`  | jsonb       | Yes      | Changed fields after write. `null` for delete.                                                                                                                                   | `{"destination_location_id": "..."}` |
| `ip_address`   | varchar(45) | Yes      | From `X-Forwarded-For` or socket peer                                                                                                                                            | `10.10.2.42`                         |
| `created_at`   | timestamptz | No       |                                                                                                                                                                                  | `2026-01-10 09:30:00+07`             |

Indexes: `ix_audit_entity` on `(entity_type, entity_id, created_at DESC)`, `ix_audit_module_created` on `(module, created_at DESC)`.

### WORK_ORDER_DAILY_COUNTERS

Postgres fallback for the Redis-based daily counter.

| Column         | Type | Nullable | Description                                             | Example      |
| -------------- | ---- | -------- | ------------------------------------------------------- | ------------ |
| `counter_date` | date | No       | Primary key. Calendar day in Asia/Jakarta.              | `2026-01-10` |
| `next_number`  | int  | No       | Next `XXXX` value to issue. Starts at `1` each new day. | `18`         |

## 6.3 Role Definitions

| Role code     | UI label        | Default landing page     | Sidebar                                               |
| ------------- | --------------- | ------------------------ | ----------------------------------------------------- |
| `fieldman_1`  | `"Fieldman 1"`  | `/work-orders/ongoing`   | Work Order (SPK)                                      |
| `fieldman_2`  | `"Fieldman 2"`  | `/work-orders/ongoing`   | Work Order (SPK)                                      |
| `super_admin` | `"Super Admin"` | `/work-orders/ongoing`   | Work Order (SPK), Audit Trail, Master Data, Reporting |
| `cashier`     | `"Kasir"`       | `"Pencairan Uang Jalan"` | Pencairan Uang Jalan (AC-27.01)                       |

## 6.4 Action Permission Matrix (AC-referenced)

Every row cites the Acceptance Criterion that authorizes it.

| Action                                                    | Fieldman 1 | Fieldman 2 | Super Admin | AC reference                                               |
| --------------------------------------------------------- | ---------- | ---------- | ----------- | ---------------------------------------------------------- |
| View Ongoing / Ready / Done list                          | Yes        | Yes        | Yes         | AC-13.01, AC-13.02, AC-13.03                               |
| Create work order                                         | Yes        | No         | No          | AC-01.01 (role "Fieldman 1")                               |
| View work order detail                                    | Yes        | Yes        | Yes         | AC-11.01, AC-11.02, AC-11.03                               |
| Print work order + primary voucher on create              | Yes        | No         | No          | AC-04.01, AC-04.02                                         |
| Reprint work order (SPK)                                  | Yes        | No         | Yes         | AC-13.05, AC-13.07                                         |
| Reprint primary voucher                                   | Yes        | No         | Yes         | AC-13.05, AC-13.07                                         |
| Print additional voucher                                  | Yes        | No         | Yes         | AC-12.01, AC-13.05, AC-13.07                               |
| Edit work order (Ongoing)                                 | Yes        | No         | Yes         | AC-10.02, AC-10.03, AC-13.05, AC-13.07                     |
| Edit work order Section I (Ready, inline pencil)          | No         | Yes        | Yes         | AC-07.04                                                   |
| Edit work order (Done)                                    | No         | Yes        | Yes         | AC-13.12, AC-13.13                                         |
| Transition Ongoing to Ready (`"Selesai"`)                 | No         | Yes        | No          | AC-06.01, AC-13.06                                         |
| Transition Ready to Done (`"Proses SPK"` final `"Kirim"`) | No         | Yes        | No          | AC-09.06, AC-13.09                                         |
| Upload / replace attachments                              | No         | Yes        | Yes         | AC-09.01, AC-09.02 (via Edit Done)                         |
| Add `"Uang Jalan Tambahan"`                               | No         | No         | Yes         | AC-05.01, AC-05.02, AC-13.07                               |
| View Audit Trail                                          | No         | No         | Yes         | AC-14.01                                                   |
| Manage master data                                        | No         | No         | Yes         | US-17, US-18, US-19, US-20, US-21, US-22, US-23 (Sprint 4) |
| View reporting pages + Export Report                      | No         | No         | Yes         | US-R01, US-R07, US-R13, US-R19, US-R25, US-R32 (Sprint 5)  |

Cashier actions are scoped to voucher redemption only — Cashier has no row in the work-order or master-data actions above (all `No`).

| Cashier action                                       | Cashier | AC reference                 |
| ---------------------------------------------------- | ------- | ---------------------------- |
| Scan voucher QR (resolve to `"Informasi Voucher"`)   | Yes     | AC-29.01, AC-29.02           |
| Redeem voucher (records `redeemed_by`)               | Yes     | AC-29.03 to AC-29.08         |
| View global `"Riwayat Pencairan"` (list + totals)    | Yes     | AC-28.01, AC-28.02           |
| Any SPK create / edit / process / master-data action | No      | US-27 (redemption-only role) |

## 6.5 Field-Level Edit Permission on Work Orders (AC-referenced)

Edit permission depends on role AND current status.

### During status `ongoing` (`"Edit SPK"` form)

Source of truth: AC-10.02 (Fieldman 1) and AC-10.03 (Super Admin).

| Field                     | Fieldman 1   | Fieldman 2 | Super Admin | Note                                                                                                       |
| ------------------------- | ------------ | ---------- | ----------- | ---------------------------------------------------------------------------------------------------------- |
| `work_order_number`       | No (auto)    | No         | No          | Permanently locked (generator-owned)                                                                       |
| `order_date`              | Yes          | N/A        | Yes         | AC-10.02                                                                                                   |
| `order_type`              | No (SA only) | N/A        | Yes         | AC-10.02 (Super Admin Only)                                                                                |
| `customer_id`             | Yes          | N/A        | Yes         | AC-10.02                                                                                                   |
| `material_id`             | Yes          | N/A        | Yes         | AC-10.02. Mandatory when `order_type = 'trucking_material'`                                                |
| `origin_location_id`      | Yes          | N/A        | Yes         | AC-10.02. Triggers `travel_allowance_amount` relookup.                                                     |
| `destination_location_id` | Yes          | N/A        | Yes         | AC-10.02. Triggers `travel_allowance_amount` relookup.                                                     |
| `vehicle_type`            | Yes          | N/A        | Yes         | AC-10.02                                                                                                   |
| `vehicle_id`              | Yes          | N/A        | Yes         | AC-10.02                                                                                                   |
| `driver_id`               | Yes          | N/A        | Yes         | AC-10.02                                                                                                   |
| `delivery_note_number`    | Yes          | N/A        | Yes         | AC-10.02. Re-validate uniqueness on save.                                                                  |
| `delivery_order_number`   | Yes          | N/A        | Yes         | AC-10.02. Re-validate uniqueness on save.                                                                  |
| `has_travel_allowance`    | Yes          | N/A        | Yes         | AC-10.02: `"Uang Jalan Dimuka"` checkbox is toggleable by Fieldman. AC-10.06 (locked once redeemed)        |
| `travel_allowance_amount` | No (SA only) | N/A        | Yes         | AC-10.02: `"Uang Jalan Dimuka"` nominal is read-only, Super Admin Only. AC-10.06 (read-only once redeemed) |

Fieldman 2 does not have an `"Edit SPK"` entry point on Ongoing (their action is `"Selesai"` per AC-13.06).

### During status `ready_to_process` (`"Proses SPK"` -> Section I `"Edit SPK"`)

Source of truth: AC-07.04.

| Field                     | Fieldman 2   | Super Admin | Note               |
| ------------------------- | ------------ | ----------- | ------------------ |
| `work_order_number`       | No           | No          | Permanently locked |
| `order_date`              | Yes          | Yes         | AC-07.04           |
| `order_type`              | No (SA only) | Yes         | AC-07.04           |
| `customer_id`             | Yes          | Yes         | AC-07.04           |
| `material_id`             | Yes          | Yes         | AC-07.04           |
| `origin_location_id`      | Yes          | Yes         | AC-07.04           |
| `destination_location_id` | Yes          | Yes         | AC-07.04           |
| `vehicle_type`            | Yes          | Yes         | AC-07.04           |
| `vehicle_id`              | Yes          | Yes         | AC-07.04           |
| `driver_id`               | No (SA only) | Yes         | AC-07.04           |
| `delivery_note_number`    | No (SA only) | Yes         | AC-07.04           |
| `delivery_order_number`   | No (SA only) | Yes         | AC-07.04           |
| `has_travel_allowance`    | No (SA only) | Yes         | AC-07.04           |
| `travel_allowance_amount` | No (SA only) | Yes         | AC-07.04           |

### During status `done`

Source of truth: AC-10.04 (Super Admin Section I), AC-10.07 (Fieldman 2 Section II + III).

- Section I (`"Detail SPK 1"`) is editable by Super Admin only; same column permissions as Section I under `ongoing` above, except that `has_travel_allowance`, `travel_allowance_amount`, and `additional_travel_allowance_amount` are strictly read-only once status is `done` (AC-10.04, AC-10.05).
- Section II (volume fields) and Section III (attachments) are editable by both Fieldman 2 and Super Admin via per-field pencil or per-file change actions (AC-10.07).

## 6.6 Cascade and Deletion Rules

- Master data is never hard-deleted. `is_active = false` is the soft delete. Autocomplete queries filter by `is_active = true`.
- Work orders are never hard-deleted. Old `done` rows stay as historical records.
- Attachments: replacing an attachment marks the old row `is_current = false` and inserts a new row with `version = prev + 1`. S3 objects retained.
- `voucher_redemptions` is append-only. Never updated after insert.
- `audit_logs` is append-only. The app DB role has no `UPDATE` or `DELETE` on it.

## 6.7 Invariants and Business Rules Referenced From Schema

1. `work_order_number` is generated once at create, immutable. Daily-reset counter `work_order_daily_counters`. See [05-module-definitions.md §5.10.1](05-module-definitions.md).
2. `display_number` set only at `done` transition. Format `<OT>.<VT>.<work_order_number>` where `OT` is `TM`/`TO` and `VT` is `INT`/`EXT` (AC-09.09). See §5.10.2.
3. `travel_allowance_amount` is a lookup from `travel_allowance_rates` whenever `has_travel_allowance = true` and `origin_location_id` + `destination_location_id` change. On `done` status, `travel_allowance_amount` and `additional_travel_allowance_amount` can be corrected by Super Admin; only the database column values are updated, and the voucher record and its redemption state are left completely untouched.
4. Section II volume fields are computed per the formulas in §5.10.4.
5. Four of the five attachment categories are mandatory to transition `ready_to_process -> done`. `others` is optional and accepts multiple files (AC-09.02).
6. Voucher reprint behavior (AC-26.02): Simple reprint does NOT change the QR token — only increments `reprint_count`. QR token is refreshed (invalidate old, issue new) only when QR-relevant fields change: Nominal Uang Jalan, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan.

## 6.8 Reporting Read Model (Sprint 5)

Reporting adds **no tables and no write path**. Each report is a query over `work_orders` filtered to `status = 'done'`, joined to master data for display names, with `work_order_volumes` for QTY. The reporting module owns none of these rows; it only reads them.

Five reports share this read model (purchase jasa angkut, purchase material, sale material, sale jasa angkut, uang jalan); they differ only in which columns show. Column-to-source mapping:

| Report column                    | Source                                                                                                                                                                                                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TANGGAL                          | `work_orders.order_date` (Tanggal SPK). Default row order, oldest first.                                                                                                                                                                                                          |
| NAMA PEMASOK                     | Pembelian Jasa Angkut: `work_orders.vehicle_id -> vehicles.supplier_id -> suppliers.name` (external). Pembelian Material: `work_orders.origin_location_id -> locations.name` (origin = material vendor). Label stays "Nama Pemasok" on both.                                      |
| NAMA PELANGGAN                   | `work_orders.customer_id -> customers.name` (sale reports)                                                                                                                                                                                                                        |
| NAMA SOPIR                       | `work_orders.driver_id -> drivers.name` (uang jalan report)                                                                                                                                                                                                                       |
| JENIS KENDARAAN                  | `work_orders.vehicle_id -> vehicles.vehicle_category_id -> categories.name` (uang jalan column). The master-data Kendaraan page labels this field "Jenis Kendaraan" (US-R00); the column name `vehicle_category_id` is unchanged.                                                 |
| ASAL / TUJUAN                    | `origin_location_id` / `destination_location_id -> locations.name`                                                                                                                                                                                                                |
| NO. DO BDS                       | `work_orders.delivery_order_number` (pembelian material)                                                                                                                                                                                                                          |
| NO. S/J BDS                      | `work_orders.delivery_note_number`                                                                                                                                                                                                                                                |
| NOPOL                            | `work_orders.vehicle_id -> vehicles.plate_number`                                                                                                                                                                                                                                 |
| NAMA MATERIAL                    | `work_orders.material_id -> materials.name`. Usually empty on Penjualan Jasa Angkut (trucking_only SPKs carry no material); rendered blank/`-`.                                                                                                                                   |
| QTY (TON) / QTY (M3)             | `work_order_volumes.loading_volume_tons` / `loading_volume_m3` (pembelian jasa angkut, pembelian material, penjualan material; not on uang jalan)                                                                                                                                 |
| QTY LOADING (TON) / (M3)         | `work_order_volumes.loading_volume_tons` / `loading_volume_m3` (penjualan jasa angkut only)                                                                                                                                                                                       |
| QTY UNLOADING (TON) / (M3)       | `work_order_volumes.unloading_volume_tons` / `unloading_volume_m3` (penjualan jasa angkut only)                                                                                                                                                                                   |
| SELISIH LOAD-UNLOAD (TON) / (M3) | `work_order_volumes.volume_difference_tons` / `volume_difference_m3` (penjualan jasa angkut only; export intentionally shows Loading − Unloading per the client template, while the on-screen list endpoint shows the stored Unloading − Loading per AC-08.05; see Note 4 below). |
| UANG JALAN                       | `work_orders.travel_allowance_amount` (uang jalan report; **real data today**)                                                                                                                                                                                                    |
| HARSAT, DPP, PPN, TOTAL          | **No source yet.** Rendered `-` on the four purchase/sale reports (AC-R01.06, AC-R07.05, AC-R13.05, AC-R19.06). A next-phase finance module supplies these. `PPH21/23` is not a column.                                                                                           |

Notes carried from the business docs:

1. The Total row on the purchase/sale reports sums the QTY columns plus DPP, PPN, TOTAL over the filtered rows; while the financial columns are empty, only the QTY totals carry values. Penjualan Jasa Angkut sums every visible Loading/Unloading/Selisih column (see the Jenis Kuantitas filter in [13-reporting-strategy.md §13.2](13-reporting-strategy.md)). The Uang Jalan report's Total sums only `UANG JALAN`, which is sourced today.
2. `"Nama Pemasok"` differs by report: Pembelian Jasa Angkut uses the external vehicle's supplier (`vehicles.supplier_id -> suppliers.name`); Pembelian Material uses the origin location (`origin_location_id -> locations.name`). The label stays "Nama Pemasok" on both. Per-report row scope (beyond `status = 'done'`): the material reports include only `order_type = 'trucking_material'`; Penjualan Jasa Angkut only `order_type = 'trucking_only'`; Pembelian Jasa Angkut only external-vehicle SPKs (grooming E4). Full behaviour in [13-reporting-strategy.md §13.2](13-reporting-strategy.md).
3. Column sorting (US-R31) carries no acceptance criteria and is deferred; the table ships Tanggal-ascending with no sort control. Pagination is fixed at 10 rows per page. See [13-reporting-strategy.md §13.1](13-reporting-strategy.md).
4. Sign of SELISIH LOAD-UNLOAD: the database stores `Unloading − Loading` (AC-08.05). On the Penjualan Jasa Angkut report, both the on-screen list endpoint and the XLSX export show `Loading − Unloading` to match the client's Excel template and the column header (`reporting-quantity.ts`, `loadMinusUnload`). This replaces the earlier split from PR #303, which had the table show the stored sign (Tech Lead-confirmed decision, PR #333).

Query scoping, cascading filter-option resolution, the 62-day date window, and column auto-hide are specified once in [13-reporting-strategy.md](13-reporting-strategy.md).
