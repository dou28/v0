// ========================================
// INTERFACES TYPESCRIPT - SYSTÈME BUDGET
// ========================================

/**
 * Table: budget_settings
 * Description: Configuration des budgets mensuel, trimestriel et annuel par organisation
 */
export interface BudgetSettings {
  id: string; // uuid
  organization_id: string; // uuid
  monthly_budget: number; // numeric
  quarterly_budget: number; // numeric
  annual_budget: number; // numeric
  created_at: string; // timestamp with time zone (ISO 8601)
  updated_at: string; // timestamp with time zone (ISO 8601)
}

/**
 * Table: expense_categories
 * Description: Catégories de dépenses et revenus avec montants par période
 */
export interface ExpenseCategory {
  id: string; // uuid
  organization_id: string; // uuid
  name: string; // text
  amount: number; // numeric
  period: 'monthly' | 'quarterly' | 'annual'; // text enum
  type: 'expense' | 'income'; // text enum
  color?: string; // text (optionnel - code couleur hex)
  created_at: string; // timestamp with time zone (ISO 8601)
}

/**
 * Table: transactions
 * Description: Transactions individuelles (dépenses ou revenus)
 */
export interface Transaction {
  id: string; // uuid
  organization_id: string; // uuid
  label: string; // text (description de la transaction)
  amount: number; // numeric
  date: string; // date (format YYYY-MM-DD)
  type: 'expense' | 'income'; // text enum
  created_at: string; // timestamp with time zone (ISO 8601)
}

// ========================================
// DONNÉES D'EXEMPLE (JSON)
// ========================================

/**
 * BUDGET SETTINGS - Exemples
 */
export const sampleBudgetSettings: BudgetSettings[] = [
  {
    id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    monthly_budget: 5000,
    quarterly_budget: 15000,
    annual_budget: 60000,
    created_at: "2024-01-01T10:00:00.000Z",
    updated_at: "2024-01-01T10:00:00.000Z"
  },
  {
    id: "b2c3d4e5-f6a7-8901-bcde-f12345678901",
    organization_id: "5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9",
    monthly_budget: 8000,
    quarterly_budget: 24000,
    annual_budget: 96000,
    created_at: "2024-02-15T14:30:00.000Z",
    updated_at: "2024-03-20T09:15:00.000Z"
  }
];

/**
 * EXPENSE CATEGORIES - Exemples
 */
export const sampleExpenseCategories: ExpenseCategory[] = [
  // Dépenses mensuelles
  {
    id: "c3d4e5f6-a7b8-9012-cdef-123456789012",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    name: "Carburant",
    amount: 1200,
    period: "monthly",
    type: "expense",
    color: "#ef4444",
    created_at: "2024-01-01T10:00:00.000Z"
  },
  {
    id: "d4e5f6a7-b8c9-0123-def1-234567890123",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    name: "Entretien véhicules",
    amount: 800,
    period: "monthly",
    type: "expense",
    color: "#f59e0b",
    created_at: "2024-01-01T10:00:00.000Z"
  },
  {
    id: "e5f6a7b8-c9d0-1234-ef12-345678901234",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    name: "Salaires chauffeurs",
    amount: 3500,
    period: "monthly",
    type: "expense",
    color: "#3b82f6",
    created_at: "2024-01-01T10:00:00.000Z"
  },
  
  // Revenus mensuels
  {
    id: "f6a7b8c9-d0e1-2345-f123-456789012345",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    name: "Courses taxi",
    amount: 6500,
    period: "monthly",
    type: "income",
    color: "#10b981",
    created_at: "2024-01-01T10:00:00.000Z"
  },
  {
    id: "a7b8c9d0-e1f2-3456-1234-567890123456",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    name: "Contrats entreprise",
    amount: 2000,
    period: "monthly",
    type: "income",
    color: "#059669",
    created_at: "2024-01-01T10:00:00.000Z"
  },

  // Dépenses trimestrielles
  {
    id: "b8c9d0e1-f2a3-4567-2345-678901234567",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    name: "Assurance flotte",
    amount: 3000,
    period: "quarterly",
    type: "expense",
    color: "#8b5cf6",
    created_at: "2024-01-01T10:00:00.000Z"
  },

  // Dépenses annuelles
  {
    id: "c9d0e1f2-a3b4-5678-3456-789012345678",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    name: "Renouvellement licences",
    amount: 5000,
    period: "annual",
    type: "expense",
    color: "#ec4899",
    created_at: "2024-01-01T10:00:00.000Z"
  }
];

/**
 * TRANSACTIONS - Exemples
 */
export const sampleTransactions: Transaction[] = [
  // Dépenses
  {
    id: "d0e1f2a3-b4c5-6789-4567-890123456789",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Plein essence - Véhicule ABC-123",
    amount: 85.50,
    date: "2026-01-11",
    type: "expense",
    created_at: "2026-01-11T08:30:00.000Z"
  },
  {
    id: "e1f2a3b4-c5d6-7890-5678-901234567890",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Réparation freins - Véhicule XYZ-456",
    amount: 320.00,
    date: "2026-01-10",
    type: "expense",
    created_at: "2026-01-10T14:15:00.000Z"
  },
  {
    id: "f2a3b4c5-d6e7-8901-6789-012345678901",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Péage autoroute A6",
    amount: 45.80,
    date: "2026-01-10",
    type: "expense",
    created_at: "2026-01-10T16:45:00.000Z"
  },
  {
    id: "a3b4c5d6-e7f8-9012-7890-123456789012",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Achat pneus hiver x4",
    amount: 480.00,
    date: "2026-01-09",
    type: "expense",
    created_at: "2026-01-09T11:20:00.000Z"
  },
  {
    id: "b4c5d6e7-f8a9-0123-8901-234567890123",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Lavage extérieur + intérieur",
    amount: 35.00,
    date: "2026-01-08",
    type: "expense",
    created_at: "2026-01-08T17:00:00.000Z"
  },

  // Revenus
  {
    id: "c5d6e7f8-a9b0-1234-9012-345678901234",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Course aéroport Charles de Gaulle",
    amount: 125.00,
    date: "2026-01-11",
    type: "income",
    created_at: "2026-01-11T09:00:00.000Z"
  },
  {
    id: "d6e7f8a9-b0c1-2345-0123-456789012345",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Courses journée complète",
    amount: 350.00,
    date: "2026-01-10",
    type: "income",
    created_at: "2026-01-10T20:30:00.000Z"
  },
  {
    id: "e7f8a9b0-c1d2-3456-1234-567890123456",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Contrat mensuel entreprise ACME",
    amount: 2000.00,
    date: "2026-01-10",
    type: "income",
    created_at: "2026-01-10T10:00:00.000Z"
  },
  {
    id: "f8a9b0c1-d2e3-4567-2345-678901234567",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Courses multiples - 8 clients",
    amount: 185.50,
    date: "2026-01-09",
    type: "income",
    created_at: "2026-01-09T18:45:00.000Z"
  },
  {
    id: "a9b0c1d2-e3f4-5678-3456-789012345678",
    organization_id: "abf6a3a9-3549-40d5-80d2-81d79c888d36",
    label: "Course VIP - Événement privé",
    amount: 450.00,
    date: "2026-01-08",
    type: "income",
    created_at: "2026-01-08T21:00:00.000Z"
  }
];

// ========================================
// TYPES HELPERS
// ========================================

/**
 * Type pour les statistiques calculées du dashboard
 */
export interface BudgetStats {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  monthlyProgress: number; // Pourcentage (0-100)
  quarterlyProgress: number; // Pourcentage (0-100)
  annualProgress: number; // Pourcentage (0-100)
}

/**
 * Type pour les données du graphique
 */
export interface ChartData {
  name: string; // Nom de la catégorie ou du mois
  income: number;
  expense: number;
  balance?: number;
}

/**
 * Type pour créer une nouvelle transaction
 */
export interface CreateTransactionInput {
  organization_id: string;
  label: string;
  amount: number;
  date: string; // Format YYYY-MM-DD
  type: 'expense' | 'income';
}

/**
 * Type pour créer une nouvelle catégorie
 */
export interface CreateExpenseCategoryInput {
  organization_id: string;
  name: string;
  amount: number;
  period: 'monthly' | 'quarterly' | 'annual';
  type: 'expense' | 'income';
  color?: string;
}

/**
 * Type pour mettre à jour les budgets
 */
export interface UpdateBudgetSettingsInput {
  monthly_budget?: number;
  quarterly_budget?: number;
  annual_budget?: number;
}
