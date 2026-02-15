import { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { supabase } from "../utils/supabase/client";
import { useData } from "../contexts/DataContext";
import { useNavigation } from "../contexts/NavigationContext";
import { useEditMode } from "../contexts/EditModeContext";
import { MyAccount } from "./MyAccount";
import { SettingsPage } from "./SettingsPage";
import { UserManagementPage } from "./UserManagementPage";
import { HistoryPage } from "./HistoryPage";
import { AccessManagementPage } from "./AccessManagementPage";
import { OnlineUsersPage } from "./OnlineUsersPage";
import { EditModePage } from "./EditModePage";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  PieChart,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Edit2,
  Check,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { toast } from "sonner";
import { formatDateFr } from "@/utils/formatters";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "./ui/dialog";
import { UserMenu } from "./UserMenu";

interface BudgetDashboardProps {
  organizationName?: string;
  userEmail?: string;
  onLogout?: () => void;
  onBackToOrgs?: () => void;
}

export function BudgetDashboard({ organizationName, userEmail, onLogout, onBackToOrgs }: BudgetDashboardProps) {
  const { organizationId } = useData();
  const { currentView, setCurrentView } = useNavigation();
  const { isEditMode } = useEditMode();
  const [selectedPeriod, setSelectedPeriod] = useState<"monthly" | "quarterly" | "annual">("monthly");
 
  const [budgetSettings, setBudgetSettings] = useState<any>(null);
  const [monthlyBudget, setMonthlyBudget] = useState("5000");
  const [quarterlyBudget, setQuarterlyBudget] = useState("15000");
  const [annualBudget, setAnnualBudget] = useState("60000");
 
  const [isEditingMonthly, setIsEditingMonthly] = useState(false);
  const [isEditingQuarterly, setIsEditingQuarterly] = useState(false);
  const [isEditingAnnual, setIsEditingAnnual] = useState(false);
  const [tempBudget, setTempBudget] = useState("");

  const [expenseCategories, setExpenseCategories] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Charger les données depuis Supabase
  const loadData = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      // 1. Budget Settings
      const { data: settings } = await supabase
        .from('budget_settings')
        .select('*')
        .eq('organization_id', organizationId)
        .maybeSingle();

      if (settings) {
        setBudgetSettings(settings);
        setMonthlyBudget((settings as any).monthly_budget?.toString() || "5000");
        setQuarterlyBudget((settings as any).quarterly_budget?.toString() || "15000");
        setAnnualBudget((settings as any).annual_budget?.toString() || "60000");
      } else {
        // Créer les paramètres par défaut s'ils n'existent pas
        const { data: newSettings } = await supabase
          .from('budget_settings')
          .insert({ organization_id: organizationId } as any)
          .select()
          .single();
        if (newSettings) setBudgetSettings(newSettings);
      }

      // 2. Expense Categories
      const { data: categories } = await supabase
        .from('expense_categories')
        .select('*')
        .eq('organization_id', organizationId);
     
      if (categories) setExpenseCategories(categories);

      // 3. Transactions
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .eq('organization_id', organizationId)
        .order('date', { ascending: false })
        .limit(20);

      if (transactions) setRecentTransactions(transactions);

    } catch (error) {
      console.error("Erreur chargement budget:", error);
      toast.error("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Calculs dynamiques basés sur les transactions
  const calculateExpenses = (period: "monthly" | "quarterly" | "annual") => {
    const now = new Date();
    return recentTransactions.filter(t => {
      const d = new Date(t.date);
      if (t.type !== 'expense') return false;
     
      if (period === 'monthly') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      } else if (period === 'quarterly') {
        const currentQuarter = Math.floor(now.getMonth() / 3);
        const tQuarter = Math.floor(d.getMonth() / 3);
        return tQuarter === currentQuarter && d.getFullYear() === now.getFullYear();
      } else {
        return d.getFullYear() === now.getFullYear();
      }
    }).reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);
  };

  const monthlyExpenses = calculateExpenses('monthly');
  const quarterlyExpenses = calculateExpenses('quarterly');
  const annualExpenses = calculateExpenses('annual');

  const monthlyRemaining = parseFloat(monthlyBudget) - monthlyExpenses;
  const quarterlyRemaining = parseFloat(quarterlyBudget) - quarterlyExpenses;
  const annualRemaining = parseFloat(annualBudget) - annualExpenses;

  const monthlyPercentage = (monthlyExpenses / parseFloat(monthlyBudget)) * 100;
  const quarterlyPercentage = (quarterlyExpenses / parseFloat(quarterlyBudget)) * 100;
  const annualPercentage = (annualExpenses / parseFloat(annualBudget)) * 100;

  const handleEditBudget = (type: "monthly" | "quarterly" | "annual") => {
    if (type === "monthly") {
      setTempBudget(monthlyBudget);
      setIsEditingMonthly(true);
    } else if (type === "quarterly") {
      setTempBudget(quarterlyBudget);
      setIsEditingQuarterly(true);
    } else {
      setTempBudget(annualBudget);
      setIsEditingAnnual(true);
    }
  };

  const handleSaveBudget = async (type: "monthly" | "quarterly" | "annual") => {
    if (tempBudget && !isNaN(parseFloat(tempBudget.replace(",", ".")))) {
      const value = tempBudget.replace(",", ".");
     
      try {
        const updateData: any = { organization_id: organizationId };
        if (type === "monthly") updateData.monthly_budget = parseFloat(value);
        if (type === "quarterly") updateData.quarterly_budget = parseFloat(value);
        if (type === "annual") updateData.annual_budget = parseFloat(value);

        const { error } = await supabase
          .from('budget_settings')
          .upsert(updateData, { onConflict: 'organization_id' });

        if (error) throw error;

        if (type === "monthly") {
          setMonthlyBudget(value);
          setIsEditingMonthly(false);
        } else if (type === "quarterly") {
          setQuarterlyBudget(value);
          setIsEditingQuarterly(false);
        } else {
          setAnnualBudget(value);
          setIsEditingAnnual(false);
        }
        toast.success("Budget mis à jour !");
      } catch (e) {
        console.error(e);
        toast.error("Erreur sauvegarde budget");
      }
    } else {
      toast.error("Veuillez entrer un montant valide");
    }
  };

  const handleCancelEdit = () => {
    setIsEditingMonthly(false);
    setIsEditingQuarterly(false);
    setIsEditingAnnual(false);
    setTempBudget("");
  };

  const [showExpenseDialog, setShowExpenseDialog] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [expenseForm, setExpenseForm] = useState({
    name: "",
    amount: "",
    period: "monthly" as "monthly" | "quarterly" | "annual",
    type: "expense" as "expense" | "income",
  });

  const availableColors = [
    "from-blue-500 to-blue-600",
    "from-purple-500 to-purple-600",
    "from-green-500 to-green-600",
    "from-orange-500 to-orange-600",
    "from-pink-500 to-pink-600",
    "from-red-500 to-red-600",
    "from-yellow-500 to-yellow-600",
    "from-indigo-500 to-indigo-600",
    "from-teal-500 to-teal-600",
    "from-cyan-500 to-cyan-600",
  ];

  const handleAddExpense = () => {
    setEditingExpense(null);
    setExpenseForm({ name: "", amount: "", period: "monthly", type: "expense" });
    setShowExpenseDialog(true);
  };

  const handleEditExpense = (expense: any) => {
    setEditingExpense(expense);
    setExpenseForm({ name: expense.name, amount: expense.amount.toString(), period: expense.period, type: expense.type });
    setShowExpenseDialog(true);
  };

  // Mise à jour : Utilisation de Supabase pour sauvegarder les catégories
  const handleSaveExpense = async () => {
    if (!expenseForm.name || !expenseForm.amount) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    const amount = parseFloat(expenseForm.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Veuillez entrer un montant valide");
      return;
    }

    const color = availableColors[expenseCategories.length % availableColors.length];

    try {
      const payload: any = {
        name: expenseForm.name,
        amount,
        period: expenseForm.period,
        type: expenseForm.type,
        color: editingExpense ? editingExpense.color : color,
        organization_id: organizationId,
        percentage: 0 // Sera recalculé localement ou ignoré
      };

      if (editingExpense) {
        // Modification Supabase
        // @ts-ignore - Supabase types générique
        const { data, error } = await (supabase as any)
          .from('expense_categories')
          .update(payload)
          .eq('id', editingExpense.id)
          .select()
          .single();

        if (error) throw error;

        setExpenseCategories(prev => 
          prev.map((cat) => cat.id === editingExpense.id ? data : cat)
        );
        toast.success("Catégorie modifiée avec succès");
      } else {
        // Ajout Supabase
        // @ts-ignore - Supabase types générique
        const { data, error } = await (supabase as any)
          .from('expense_categories')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;

        setExpenseCategories(prev => [...prev, data]);
        toast.success("Catégorie ajoutée avec succès");
      }

      setShowExpenseDialog(false);
      setExpenseForm({ name: "", amount: "", period: "monthly", type: "expense" });
    } catch (e) {
      console.error(e);
      toast.error("Erreur lors de la sauvegarde de la catégorie");
    }
  };

  // Mise à jour : Suppression via Supabase
  const handleDeleteExpense = async (id: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette catégorie ?")) {
      try {
        const { error } = await supabase
          .from('expense_categories')
          .delete()
          .eq('id', id);

        if (error) throw error;

        setExpenseCategories(prev => prev.filter((cat) => cat.id !== id));
        toast.success("Catégorie supprimée");
      } catch (e) {
        console.error(e);
        toast.error("Erreur lors de la suppression");
      }
    }
  };

  // Recalculer les pourcentages
  const totalExpenses = expenseCategories.reduce((sum, cat) => sum + cat.amount, 0);
  const categoriesWithPercentage = expenseCategories.map((cat) => ({
    ...cat,
    percentage: totalExpenses > 0 ? Math.round((cat.amount / totalExpenses) * 100) : 0,
  }));

  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<any>(null);
  const [transactionForm, setTransactionForm] = useState({
    label: "",
    amount: "",
    date: "",
    type: "expense" as "expense" | "income",
  });

  const handleAddTransaction = () => {
    setEditingTransaction(null);
    const today = new Date().toISOString().split('T')[0];
    setTransactionForm({ label: "", amount: "", date: today, type: "expense" });
    setShowTransactionDialog(true);
  };

  const handleEditTransaction = (transaction: any) => {
    setEditingTransaction(transaction);
    setTransactionForm({
      label: transaction.label,
      amount: Math.abs(transaction.amount).toString(),
      date: transaction.date, // Format YYYY-MM-DD attendu
      type: transaction.type
    });
    setShowTransactionDialog(true);
  };

  const handleSaveTransaction = async () => {
    if (!transactionForm.label || !transactionForm.amount || !transactionForm.date) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    const amount = parseFloat(transactionForm.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Veuillez entrer un montant valide");
      return;
    }

    // Le montant est négatif pour les dépenses
    const finalAmount = transactionForm.type === "expense" ? -amount : amount;

    try {
      const payload: any = {
        label: transactionForm.label,
        amount: finalAmount,
        date: transactionForm.date,
        type: transactionForm.type,
        organization_id: organizationId
      };

      if (editingTransaction) {
        // Modification
        // @ts-ignore - Supabase types générique
        const { data, error } = await (supabase as any)
          .from('transactions')
          .update(payload)
          .eq('id', editingTransaction.id)
          .select()
          .single();
         
        if (error) throw error;
       
        setRecentTransactions(prev => prev.map(t => t.id === editingTransaction.id ? data : t));
        toast.success("Transaction modifiée avec succès");
      } else {
        // Ajout
        // @ts-ignore - Supabase types générique
        const { data, error } = await (supabase as any)
          .from('transactions')
          .insert(payload)
          .select()
          .single();
         
        if (error) throw error;
       
        setRecentTransactions(prev => [data, ...prev]);
        toast.success("Transaction ajoutée avec succès");
      }

      setShowTransactionDialog(false);
      setTransactionForm({ label: "", amount: "", date: "", type: "expense" });
    } catch (e) {
      console.error(e);
      toast.error("Erreur sauvegarde transaction");
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette transaction ?")) {
      try {
        await supabase.from('transactions').delete().eq('id', id);
        setRecentTransactions(prev => prev.filter((trans) => trans.id !== id));
        toast.success("Transaction supprimée");
      } catch (e) {
        toast.error("Erreur suppression");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Render different views based on currentView */}
      {currentView === "my-account" && (
        <div>
          <Button onClick={() => setCurrentView("dashboard")} variant="ghost" className="mb-4">
            ← Retour au dashboard
          </Button>
          <MyAccount userName="Duncan Cordier" userEmail={userEmail} userRole="admin" />
        </div>
      )}

      {currentView === "edit-mode" && (
        <div>
          <Button onClick={() => setCurrentView("dashboard")} variant="ghost" className="mb-4">
            ← Retour au dashboard
          </Button>
          <EditModePage />
        </div>
      )}

      {currentView === "settings" && (
        <div>
          <Button onClick={() => setCurrentView("dashboard")} variant="ghost" className="mb-4">
            ← Retour au dashboard
          </Button>
          <SettingsPage />
        </div>
      )}

      {currentView === "user-management" && (
        <div>
          <Button onClick={() => setCurrentView("dashboard")} variant="ghost" className="mb-4">
            ← Retour au dashboard
          </Button>
          <UserManagementPage />
        </div>
      )}

      {currentView === "history" && (
        <div>
          <Button onClick={() => setCurrentView("dashboard")} variant="ghost" className="mb-4">
            ← Retour au dashboard
          </Button>
          <HistoryPage />
        </div>
      )}

      {currentView === "access" && (
        <div>
          <Button onClick={() => setCurrentView("dashboard")} variant="ghost" className="mb-4">
            ← Retour au dashboard
          </Button>
          <AccessManagementPage />
        </div>
      )}

      {currentView === "online-users" && (
        <div>
          <Button onClick={() => setCurrentView("dashboard")} variant="ghost" className="mb-4">
            ← Retour au dashboard
          </Button>
          <OnlineUsersPage />
        </div>
      )}

      {/* Dashboard View */}
      {currentView === "dashboard" && (
        <>
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Tableau de bord Budgétaire</h2>
          <p className="text-muted-foreground">Suivez vos finances en temps réel</p>
        </div>

        <div className="flex items-center gap-4 relative z-50">
          <Select value={selectedPeriod} onValueChange={(value: any) => setSelectedPeriod(value)}>
            <SelectTrigger className="w-48 shadow-3d-strong">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Vue mensuelle</SelectItem>
              <SelectItem value="quarterly">Vue trimestrielle</SelectItem>
              <SelectItem value="annual">Vue annuelle</SelectItem>
            </SelectContent>
          </Select>

          <UserMenu
            userName={organizationName ? "Duncan Cordier" : undefined}
            userEmail={userEmail}
            onLogout={onLogout}
            onChangeCompany={onBackToOrgs}
            userRole="admin"
            notificationCount={3}
            onMyAccount={() => { console.log("Mon compte"); setCurrentView("my-account"); }}
            onEditMode={() => { console.log("Mode édition"); setCurrentView("edit-mode"); }}
            onUserManagement={() => { console.log("Gestion utilisateurs"); setCurrentView("user-management"); }}
            onSettings={() => { console.log("Paramètres"); setCurrentView("settings"); }}
            onHistory={() => { console.log("Historique"); setCurrentView("history"); }}
            onAccess={() => { console.log("Gérer les accès"); setCurrentView("access"); }}
            onOnlineUsers={() => { console.log("Utilisateurs en ligne"); setCurrentView("online-users"); }}
          />
        </div>
      </div>

      {/* Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Monthly Budget */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card3D>
            <Card className={`p-6 shadow-3d-strong border-2 glass-morphism ${
              selectedPeriod === "monthly" ? "glow-effect-strong border-primary" : ""
            }`}>
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-3d-strong">
                  <Calendar className="h-5 w-5 text-white" />
                </div>
                <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                  Mensuel
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground mb-2">Budget du mois</p>
             
              {isEditingMonthly ? (
                <div className="flex items-center gap-2 mb-4">
                  <Input
                    type="text"
                    value={tempBudget}
                    onChange={(e) => setTempBudget(e.target.value)}
                    className="w-24 h-8 text-sm"
                    placeholder="5000"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => handleSaveBudget("monthly")}
                  >
                    <Check className="h-4 w-4 text-green-600" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={handleCancelEdit}
                  >
                    <X className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-4">
                  <p className="text-2xl tracking-tight">{monthlyBudget} €</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => handleEditBudget("monthly")}
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Dépensé</span>
                  <span className="font-medium">{monthlyExpenses} €</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Restant</span>
                  <span className={`font-medium ${monthlyRemaining >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {monthlyRemaining} €
                  </span>
                </div>
                <div className="h-2 bg-accent rounded-full overflow-hidden mt-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(monthlyPercentage, 100)}%` }}
                    transition={{ duration: 0.5 }}
                    className={`h-full ${
                      monthlyPercentage > 90
                        ? "bg-gradient-to-r from-red-500 to-red-600"
                        : monthlyPercentage > 70
                        ? "bg-gradient-to-r from-orange-500 to-orange-600"
                        : "bg-gradient-to-r from-green-500 to-green-600"
                    }`}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-right">
                  {monthlyPercentage.toFixed(1)}% utilisé
                </p>
              </div>
            </Card>
          </Card3D>
        </motion.div>

        {/* Quarterly Budget */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card3D>
            <Card className={`p-6 shadow-3d-strong border-2 glass-morphism ${
              selectedPeriod === "quarterly" ? "glow-effect-strong border-primary" : ""
            }`}>
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-3d-strong">
                  <PieChart className="h-5 w-5 text-white" />
                </div>
                <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">
                  Trimestriel
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground mb-2">Budget du trimestre</p>
             
              {isEditingQuarterly ? (
                <div className="flex items-center gap-2 mb-4">
                  <Input
                    type="text"
                    value={tempBudget}
                    onChange={(e) => setTempBudget(e.target.value)}
                    className="w-24 h-8 text-sm"
                    placeholder="15000"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => handleSaveBudget("quarterly")}
                  >
                    <Check className="h-4 w-4 text-green-600" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={handleCancelEdit}
                  >
                    <X className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-4">
                  <p className="text-2xl tracking-tight">{quarterlyBudget} €</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => handleEditBudget("quarterly")}
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Dépensé</span>
                  <span className="font-medium">{quarterlyExpenses} €</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Restant</span>
                  <span className={`font-medium ${quarterlyRemaining >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {quarterlyRemaining} €
                  </span>
                </div>
                <div className="h-2 bg-accent rounded-full overflow-hidden mt-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(quarterlyPercentage, 100)}%` }}
                    transition={{ duration: 0.5 }}
                    className={`h-full ${
                      quarterlyPercentage > 90
                        ? "bg-gradient-to-r from-red-500 to-red-600"
                        : quarterlyPercentage > 70
                        ? "bg-gradient-to-r from-orange-500 to-orange-600"
                        : "bg-gradient-to-r from-green-500 to-green-600"
                    }`}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-right">
                  {quarterlyPercentage.toFixed(1)}% utilisé
                </p>
              </div>
            </Card>
          </Card3D>
        </motion.div>

        {/* Annual Budget */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card3D>
            <Card className={`p-6 shadow-3d-strong border-2 glass-morphism ${
              selectedPeriod === "annual" ? "glow-effect-strong border-primary" : ""
            }`}>
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-3d-strong">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
                <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                  Annuel
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground mb-2">Budget de l'année</p>
             
              {isEditingAnnual ? (
                <div className="flex items-center gap-2 mb-4">
                  <Input
                    type="text"
                    value={tempBudget}
                    onChange={(e) => setTempBudget(e.target.value)}
                    className="w-24 h-8 text-sm"
                    placeholder="60000"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => handleSaveBudget("annual")}
                  >
                    <Check className="h-4 w-4 text-green-600" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={handleCancelEdit}
                  >
                    <X className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-4">
                  <p className="text-2xl tracking-tight">{annualBudget} €</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => handleEditBudget("annual")}
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Dépensé</span>
                  <span className="font-medium">{annualExpenses} €</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Restant</span>
                  <span className={`font-medium ${annualRemaining >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {annualRemaining} €
                  </span>
                </div>
                <div className="h-2 bg-accent rounded-full overflow-hidden mt-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(annualPercentage, 100)}%` }}
                    transition={{ duration: 0.5 }}
                    className={`h-full ${
                      annualPercentage > 90
                        ? "bg-gradient-to-r from-red-500 to-red-600"
                        : annualPercentage > 70
                        ? "bg-gradient-to-r from-orange-500 to-orange-600"
                        : "bg-gradient-to-r from-green-500 to-green-600"
                    }`}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-right">
                  {annualPercentage.toFixed(1)}% utilisé
                </p>
              </div>
            </Card>
          </Card3D>
        </motion.div>
      </div>

      {/* Expense Categories & Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Categories */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-3d-strong">
                  <PieChart className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl">Catégories de dépenses</h3>
                  <p className="text-sm text-muted-foreground">Répartition mensuelle</p>
                </div>
              </div>

              <div className="space-y-4">
                {categoriesWithPercentage.map((category, index) => (
                  <motion.div
                    key={category.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.05 }}
                    className="p-3 rounded-lg border bg-card/50"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{category.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {category.period === "monthly" ? "Mensuel" : category.period === "quarterly" ? "Trimestriel" : "Annuel"}
                        </Badge>
                        {category.type === "income" ? (
                          <Badge className="text-xs bg-green-500/10 text-green-600 border-green-500/20">
                            <ArrowUpRight className="h-3 w-3 mr-1" />
                            Revenu
                          </Badge>
                        ) : (
                          <Badge className="text-xs bg-red-500/10 text-red-600 border-red-500/20">
                            <ArrowDownRight className="h-3 w-3 mr-1" />
                            Dépense
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${category.type === "income" ? "text-green-600" : "text-red-600"}`}>
                          {category.type === "income" ? "+" : "-"}{category.amount} €
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0"
                          onClick={() => handleEditExpense(category)}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0"
                          onClick={() => handleDeleteExpense(category.id)}
                        >
                          <Trash2 className="h-3 w-3 text-red-600" />
                        </Button>
                      </div>
                    </div>
                    <div className="h-2 bg-accent rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${category.percentage}%` }}
                        transition={{ delay: 0.6 + index * 0.05, duration: 0.5 }}
                        className={`h-full bg-gradient-to-r ${category.color}`}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{category.percentage}% du total</p>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6">
                <Button
                  onClick={handleAddExpense}
                  className="w-full shadow-3d-strong"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Ajouter une catégorie
                </Button>
              </div>
            </Card>
          </Card3D>
        </motion.div>

        {/* Recent Transactions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong">
                  <DollarSign className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl">Transactions récentes</h3>
                  <p className="text-sm text-muted-foreground">Dernières opérations</p>
                </div>
              </div>

              <div className="space-y-3">
                {recentTransactions.map((transaction, index) => (
                  <motion.div
                    key={transaction.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.05 }}
                    className="p-3 rounded-lg border bg-card/50 flex items-center justify-between"
                  >
                     <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${transaction.type === 'income' ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'}`}>
                          {transaction.type === 'income' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{transaction.label}</p>
                          <p className="text-xs text-muted-foreground">{formatDateFr(transaction.date)}</p>
                        </div>
                     </div>
                     <div className="flex items-center gap-2">
                        <span className={`font-medium text-sm ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.type === 'income' ? '+' : ''}{transaction.amount} €
                        </span>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => handleEditTransaction(transaction)}>
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => handleDeleteTransaction(transaction.id)}>
                          <Trash2 className="h-3 w-3 text-red-600" />
                        </Button>
                     </div>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6">
                <Button onClick={handleAddTransaction} className="w-full shadow-3d-strong">
                   <Plus className="mr-2 h-4 w-4" />
                   Ajouter une transaction
                </Button>
              </div>
            </Card>
          </Card3D>
        </motion.div>
      </div>

      {/* Expense Dialog */}
      <Dialog open={showExpenseDialog} onOpenChange={setShowExpenseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingExpense ? "Modifier la catégorie" : "Nouvelle catégorie"}</DialogTitle>
            <DialogDescription>
              {editingExpense ? "Modifiez les détails de la catégorie." : "Ajoutez une nouvelle catégorie de dépenses."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
             <div className="space-y-2">
                <Label>Nom</Label>
                <Input value={expenseForm.name} onChange={(e) => setExpenseForm({...expenseForm, name: e.target.value})} placeholder="Ex: Alimentation" />
             </div>
             <div className="space-y-2">
                <Label>Montant</Label>
                <Input type="number" value={expenseForm.amount} onChange={(e) => setExpenseForm({...expenseForm, amount: e.target.value})} placeholder="0.00" />
             </div>
             <div className="space-y-2">
                <Label>Période</Label>
                <Select value={expenseForm.period} onValueChange={(v: any) => setExpenseForm({...expenseForm, period: v})}>
                   <SelectTrigger><SelectValue /></SelectTrigger>
                   <SelectContent>
                      <SelectItem value="monthly">Mensuel</SelectItem>
                      <SelectItem value="quarterly">Trimestriel</SelectItem>
                      <SelectItem value="annual">Annuel</SelectItem>
                   </SelectContent>
                </Select>
             </div>
             <div className="space-y-2">
                <Label>Type</Label>
                <Select value={expenseForm.type} onValueChange={(v: any) => setExpenseForm({...expenseForm, type: v})}>
                   <SelectTrigger><SelectValue /></SelectTrigger>
                   <SelectContent>
                      <SelectItem value="expense">Dépense</SelectItem>
                      <SelectItem value="income">Revenu</SelectItem>
                   </SelectContent>
                </Select>
             </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExpenseDialog(false)}>Annuler</Button>
            <Button onClick={handleSaveExpense}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transaction Dialog */}
      <Dialog open={showTransactionDialog} onOpenChange={setShowTransactionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTransaction ? "Modifier la transaction" : "Nouvelle transaction"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
             <div className="space-y-2">
                <Label>Libellé</Label>
                <Input value={transactionForm.label} onChange={(e) => setTransactionForm({...transactionForm, label: e.target.value})} placeholder="Ex: Courses" />
             </div>
             <div className="space-y-2">
                <Label>Montant</Label>
                <Input type="number" value={transactionForm.amount} onChange={(e) => setTransactionForm({...transactionForm, amount: e.target.value})} placeholder="0.00" />
             </div>
             <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={transactionForm.date} onChange={(e) => setTransactionForm({...transactionForm, date: e.target.value})} />
             </div>
             <div className="space-y-2">
                <Label>Type</Label>
                <Select value={transactionForm.type} onValueChange={(v: any) => setTransactionForm({...transactionForm, type: v})}>
                   <SelectTrigger><SelectValue /></SelectTrigger>
                   <SelectContent>
                      <SelectItem value="expense">Dépense</SelectItem>
                      <SelectItem value="income">Revenu</SelectItem>
                   </SelectContent>
                </Select>
             </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTransactionDialog(false)}>Annuler</Button>
            <Button onClick={handleSaveTransaction}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
        </>
      )}
    </div>
  );
}