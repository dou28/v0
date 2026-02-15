Voici ma structure Supabase :

[
  {
    "table_name": "security_alerts",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "organization_members",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "organization_members",
    "column_name": "user_id",
    "data_type": "uuid"
  },
  {
    "table_name": "clients",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "clients",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "clients",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "notes",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "notes",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "notes",
    "column_name": "completed",
    "data_type": "boolean"
  },
  {
    "table_name": "notes",
    "column_name": "createdAt",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "notes",
    "column_name": "completedAt",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "drivers",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "drivers",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "drivers",
    "column_name": "isTaxi",
    "data_type": "boolean"
  },
  {
    "table_name": "drivers",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "drivers",
    "column_name": "custom_fields",
    "data_type": "jsonb"
  },
  {
    "table_name": "drivers",
    "column_name": "date_naissance",
    "data_type": "date"
  },
  {
    "table_name": "drivers",
    "column_name": "vehicule_id",
    "data_type": "uuid"
  },
  {
    "table_name": "vehicles",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "vehicles",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "vehicles",
    "column_name": "kmActuel",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "nombre_places",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "derniere_revision_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "derniere_distribution_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "derniere_courroie_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "intervalle_revision_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "intervalle_distribution_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "intervalle_courroie_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "intervalle_vidange_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "prochaine_vidange_km",
    "data_type": "integer"
  },
  {
    "table_name": "vehicles",
    "column_name": "isTaxi",
    "data_type": "boolean"
  },
  {
    "table_name": "vehicles",
    "column_name": "isTpmr",
    "data_type": "boolean"
  },
  {
    "table_name": "vehicles",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "vehicles",
    "column_name": "departure_lat",
    "data_type": "numeric"
  },
  {
    "table_name": "vehicles",
    "column_name": "departure_lng",
    "data_type": "numeric"
  },
  {
    "table_name": "vehicles",
    "column_name": "custom_fields",
    "data_type": "jsonb"
  },
  {
    "table_name": "vehicles",
    "column_name": "attelage",
    "data_type": "boolean"
  },
  {
    "table_name": "vehicles",
    "column_name": "options",
    "data_type": "jsonb"
  },
  {
    "table_name": "organizations",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "organizations",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "organizations",
    "column_name": "updated_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "organizations",
    "column_name": "created_by",
    "data_type": "uuid"
  },
  {
    "table_name": "organizations",
    "column_name": "is_deleted",
    "data_type": "boolean"
  },
  {
    "table_name": "organizations",
    "column_name": "deleted_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "organizations",
    "column_name": "deleted_by",
    "data_type": "uuid"
  },
  {
    "table_name": "organizations",
    "column_name": "contacts",
    "data_type": "jsonb"
  },
  {
    "table_name": "organizations",
    "column_name": "pro_cards",
    "data_type": "jsonb"
  },
  {
    "table_name": "interventions",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "interventions",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "interventions",
    "column_name": "cout",
    "data_type": "numeric"
  },
  {
    "table_name": "interventions",
    "column_name": "factures",
    "data_type": "jsonb"
  },
  {
    "table_name": "interventions",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "interventions",
    "column_name": "pieces_changees",
    "data_type": "jsonb"
  },
  {
    "table_name": "organization_stats",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "organization_stats",
    "column_name": "member_count",
    "data_type": "bigint"
  },
  {
    "table_name": "organization_settings",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "organization_settings",
    "column_name": "settings",
    "data_type": "jsonb"
  },
  {
    "table_name": "organization_settings",
    "column_name": "updated_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "organization_settings",
    "column_name": "updated_by",
    "data_type": "uuid"
  },
  {
    "table_name": "documents",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "documents",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "documents",
    "column_name": "uploaded_by",
    "data_type": "uuid"
  },
  {
    "table_name": "documents",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "documents",
    "column_name": "updated_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "client_vehicles",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "client_vehicles",
    "column_name": "client_id",
    "data_type": "uuid"
  },
  {
    "table_name": "client_vehicles",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "trips",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "trips",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "trips",
    "column_name": "vehicle_id",
    "data_type": "uuid"
  },
  {
    "table_name": "trips",
    "column_name": "driver_id",
    "data_type": "uuid"
  },
  {
    "table_name": "trips",
    "column_name": "start_time",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "trips",
    "column_name": "end_time",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "trips",
    "column_name": "distance_km",
    "data_type": "numeric"
  },
  {
    "table_name": "trips",
    "column_name": "price",
    "data_type": "numeric"
  },
  {
    "table_name": "trips",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "roles",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "roles",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "roles",
    "column_name": "permissions",
    "data_type": "jsonb"
  },
  {
    "table_name": "roles",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "organization_members",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "security_alerts",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "security_alerts",
    "column_name": "is_read",
    "data_type": "boolean"
  },
  {
    "table_name": "security_alerts",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "budget_settings",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "budget_settings",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "budget_settings",
    "column_name": "monthly_budget",
    "data_type": "numeric"
  },
  {
    "table_name": "budget_settings",
    "column_name": "quarterly_budget",
    "data_type": "numeric"
  },
  {
    "table_name": "budget_settings",
    "column_name": "annual_budget",
    "data_type": "numeric"
  },
  {
    "table_name": "budget_settings",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "budget_settings",
    "column_name": "updated_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "expense_categories",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "expense_categories",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "expense_categories",
    "column_name": "amount",
    "data_type": "numeric"
  },
  {
    "table_name": "expense_categories",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  },
  {
    "table_name": "transactions",
    "column_name": "id",
    "data_type": "uuid"
  },
  {
    "table_name": "transactions",
    "column_name": "organization_id",
    "data_type": "uuid"
  },
  {
    "table_name": "transactions",
    "column_name": "amount",
    "data_type": "numeric"
  },
  {
    "table_name": "transactions",
    "column_name": "date",
    "data_type": "date"
  },
  {
    "table_name": "transactions",
    "column_name": "created_at",
    "data_type": "timestamp with time zone"
  }
]