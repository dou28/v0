import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  Save,
  X,
  Download,
  Upload,
  Copy,
  Scissors,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  Calculator,
  HelpCircle,
  Check,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { toast } from "sonner";

// Définition des formules disponibles
const AVAILABLE_FORMULAS = [
  {
    name: "SUM",
    syntax: "=SUM(plage)",
    description: "Additionne tous les nombres dans une plage de cellules",
    example: "=SUM(A1:A5) → Additionne les cellules A1 à A5",
    category: "Mathématiques",
  },
  {
    name: "AVERAGE",
    syntax: "=AVERAGE(plage)",
    description: "Calcule la moyenne arithmétique d'une plage de cellules",
    example: "=AVERAGE(A1:A10) → Moyenne de A1 à A10",
    category: "Statistiques",
  },
  {
    name: "AVG",
    syntax: "=AVG(plage)",
    description: "Alias de AVERAGE - Calcule la moyenne",
    example: "=AVG(B1:B5) → Moyenne de B1 à B5",
    category: "Statistiques",
  },
  {
    name: "MIN",
    syntax: "=MIN(plage)",
    description: "Trouve la plus petite valeur dans une plage",
    example: "=MIN(A1:A10) → La plus petite valeur",
    category: "Statistiques",
  },
  {
    name: "MAX",
    syntax: "=MAX(plage)",
    description: "Trouve la plus grande valeur dans une plage",
    example: "=MAX(A1:A10) → La plus grande valeur",
    category: "Statistiques",
  },
  {
    name: "COUNT",
    syntax: "=COUNT(plage)",
    description: "Compte le nombre de cellules contenant des nombres",
    example: "=COUNT(A1:A10) → Nombre de cellules avec valeurs",
    category: "Statistiques",
  },
  {
    name: "Opérations",
    syntax: "=A1+A2 ou =A1*2",
    description: "Opérations mathématiques de base (+, -, *, /, %)",
    example: "=A1*2+B3 → Multiplie A1 par 2 et ajoute B3",
    category: "Mathématiques",
  },
];

interface Cell {
  value: string;
  formula?: string; // Formule de la cellule (ex: "=SUM(A1:A5)")
  computedValue?: string; // Valeur calculée
  style?: {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    align?: "left" | "center" | "right";
    bgColor?: string;
    textColor?: string;
  };
}

interface ExcelEditorProps {
  initialData?: Cell[][];
  fileName: string;
  onSave: (data: Cell[][]) => void;
  onClose: () => void;
}

// Fonction pour convertir une colonne en lettre (0 -> A, 1 -> B, etc.)
function colToLetter(col: number): string {
  let letter = "";
  while (col >= 0) {
    letter = String.fromCharCode(65 + (col % 26)) + letter;
    col = Math.floor(col / 26) - 1;
  }
  return letter;
}

// Fonction pour convertir une lettre en colonne (A -> 0, B -> 1, etc.)
function letterToCol(letter: string): number {
  let col = 0;
  for (let i = 0; i < letter.length; i++) {
    col = col * 26 + letter.charCodeAt(i) - 64;
  }
  return col - 1;
}

// Fonction pour extraire les nombres d'une plage de cellules
function getCellValues(data: Cell[][], range: string): number[] {
  const values: number[] = [];
  
  // Support des plages (A1:A5) et des cellules individuelles (A1)
  if (range.includes(":")) {
    const [start, end] = range.split(":");
    const startMatch = start.match(/([A-Z]+)(\d+)/);
    const endMatch = end.match(/([A-Z]+)(\d+)/);
    
    if (startMatch && endMatch) {
      const startCol = letterToCol(startMatch[1]);
      const startRow = parseInt(startMatch[2]) - 1;
      const endCol = letterToCol(endMatch[1]);
      const endRow = parseInt(endMatch[2]) - 1;
      
      for (let row = startRow; row <= endRow; row++) {
        for (let col = startCol; col <= endCol; col++) {
          if (data[row]?.[col]) {
            const cellValue = data[row][col].computedValue || data[row][col].value;
            const num = parseFloat(cellValue);
            if (!isNaN(num)) {
              values.push(num);
            }
          }
        }
      }
    }
  } else {
    // Cellule individuelle
    const match = range.match(/([A-Z]+)(\d+)/);
    if (match) {
      const col = letterToCol(match[1]);
      const row = parseInt(match[2]) - 1;
      if (data[row]?.[col]) {
        const cellValue = data[row][col].computedValue || data[row][col].value;
        const num = parseFloat(cellValue);
        if (!isNaN(num)) {
          values.push(num);
        }
      }
    }
  }
  
  return values;
}

// Fonction pour évaluer une formule
function evaluateFormula(formula: string, data: Cell[][]): string {
  try {
    // Enlever le signe =
    let expr = formula.substring(1).trim().toUpperCase();
    
    // Support des fonctions Excel
    
    // =SUM(A1:A5) ou =SUM(A1,A2,A3)
    if (expr.startsWith("SUM(")) {
      const args = expr.substring(4, expr.length - 1).split(",");
      let sum = 0;
      args.forEach(arg => {
        const values = getCellValues(data, arg.trim());
        sum += values.reduce((a, b) => a + b, 0);
      });
      return sum.toString();
    }
    
    // =AVERAGE(A1:A5) ou =AVG(A1:A5)
    if (expr.startsWith("AVERAGE(") || expr.startsWith("AVG(")) {
      const startIdx = expr.indexOf("(") + 1;
      const args = expr.substring(startIdx, expr.length - 1).split(",");
      let values: number[] = [];
      args.forEach(arg => {
        values = values.concat(getCellValues(data, arg.trim()));
      });
      const avg = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
      return avg.toFixed(2);
    }
    
    // =MIN(A1:A5)
    if (expr.startsWith("MIN(")) {
      const args = expr.substring(4, expr.length - 1).split(",");
      let values: number[] = [];
      args.forEach(arg => {
        values = values.concat(getCellValues(data, arg.trim()));
      });
      return values.length > 0 ? Math.min(...values).toString() : "0";
    }
    
    // =MAX(A1:A5)
    if (expr.startsWith("MAX(")) {
      const args = expr.substring(4, expr.length - 1).split(",");
      let values: number[] = [];
      args.forEach(arg => {
        values = values.concat(getCellValues(data, arg.trim()));
      });
      return values.length > 0 ? Math.max(...values).toString() : "0";
    }
    
    // =COUNT(A1:A5)
    if (expr.startsWith("COUNT(")) {
      const args = expr.substring(6, expr.length - 1).split(",");
      let count = 0;
      args.forEach(arg => {
        count += getCellValues(data, arg.trim()).length;
      });
      return count.toString();
    }
    
    // =A1+A2 (opérations simples avec références)
    // Remplacer les références de cellules par leurs valeurs
    const cellRefRegex = /([A-Z]+\d+)/g;
    let evalExpr = expr;
    const matches = expr.match(cellRefRegex);
    
    if (matches) {
      matches.forEach(ref => {
        const values = getCellValues(data, ref);
        const value = values.length > 0 ? values[0] : 0;
        evalExpr = evalExpr.replace(ref, value.toString());
      });
      
      // Évaluer l'expression mathématique (sécurisé)
      // Support des opérations de base: +, -, *, /, %
      try {
        const result = Function('"use strict"; return (' + evalExpr + ')')();
        return typeof result === 'number' ? result.toString() : result;
      } catch (e) {
        return "#ERROR!";
      }
    }
    
    return "#ERROR!";
  } catch (error) {
    console.error("Erreur évaluation formule:", error);
    return "#ERROR!";
  }
}

export function ExcelEditor({ initialData, fileName, onSave, onClose }: ExcelEditorProps) {
  const [data, setData] = useState<Cell[][]>(() => {
    if (initialData && initialData.length > 0) {
      return initialData;
    }
    return Array(20).fill(null).map(() => Array(10).fill(null).map(() => ({ value: "" })));
  });
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [clipboard, setClipboard] = useState<Cell | null>(null);
  const [formulaBarValue, setFormulaBarValue] = useState("");
  const [showFormulaSuggestions, setShowFormulaSuggestions] = useState(false);
  const [suggestionPosition, setSuggestionPosition] = useState({ top: 0, left: 0 });
  const [activeCell, setActiveCell] = useState<{ row: number; col: number } | null>(null);
  const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  const columns = Array.from({ length: data[0]?.length || 10 }, (_, i) => 
    colToLetter(i)
  );

  // Fonction pour recalculer toutes les formules
  const recalculateFormulas = useCallback((currentData: Cell[][]) => {
    return currentData.map((row) => 
      row.map((cell) => {
        if (cell.formula && cell.formula.startsWith("=")) {
          return {
            ...cell,
            computedValue: evaluateFormula(cell.formula, currentData)
          };
        }
        return cell;
      })
    );
  }, []);

  // Mettre à jour la barre de formule quand la sélection change
  useEffect(() => {
    if (selectedCell) {
      const cell = data[selectedCell.row]?.[selectedCell.col];
      if (cell) {
        setFormulaBarValue(cell.formula || cell.value || "");
      }
    } else {
      setFormulaBarValue("");
    }
  }, [selectedCell, data]);

  const handleCellChange = (row: number, col: number, value: string) => {
    const newData = [...data];
    if (!newData[row]) {
      newData[row] = Array(columns.length).fill(null).map(() => ({ value: "" }));
    }
    
    if (value.startsWith("=")) {
      // C'est une formule
      newData[row][col] = { 
        ...newData[row][col], 
        value: "",
        formula: value,
        computedValue: evaluateFormula(value, newData)
      };
    } else {
      // Valeur normale
      newData[row][col] = { 
        ...newData[row][col], 
        value,
        formula: undefined,
        computedValue: undefined
      };
    }
    
    // Recalculer les formules
    const updatedData = recalculateFormulas(newData);
    setData(updatedData);
  };

  const handleFormulaBarChange = (value: string) => {
    setFormulaBarValue(value);
    if (selectedCell) {
      handleCellChange(selectedCell.row, selectedCell.col, value);
    }
  };

  const handleCellStyle = (style: Partial<Cell["style"]>) => {
    if (!selectedCell) return;
    const newData = [...data];
    newData[selectedCell.row][selectedCell.col] = {
      ...newData[selectedCell.row][selectedCell.col],
      style: {
        ...newData[selectedCell.row][selectedCell.col].style,
        ...style,
      },
    };
    setData(newData);
  };

  const addRow = () => {
    setData([...data, Array(columns.length).fill(null).map(() => ({ value: "" }))]);
    toast.success("Ligne ajoutée");
  };

  const addColumn = () => {
    setData(data.map((row) => [...row, { value: "" }]));
    toast.success("Colonne ajoutée");
  };

  const deleteRow = (rowIndex: number) => {
    if (data.length <= 1) {
      toast.error("Impossible de supprimer la dernière ligne");
      return;
    }
    setData(data.filter((_, i) => i !== rowIndex));
    toast.success("Ligne supprimée");
  };

  const deleteColumn = (colIndex: number) => {
    if (data[0]?.length <= 1) {
      toast.error("Impossible de supprimer la dernière colonne");
      return;
    }
    setData(data.map((row) => row.filter((_, i) => i !== colIndex)));
    toast.success("Colonne supprimée");
  };

  const handleCopy = () => {
    if (selectedCell) {
      setClipboard(data[selectedCell.row][selectedCell.col]);
      toast.success("Cellule copiée");
    }
  };

  const handlePaste = () => {
    if (selectedCell && clipboard) {
      const newData = [...data];
      newData[selectedCell.row][selectedCell.col] = { ...clipboard };
      setData(newData);
      toast.success("Cellule collée");
    }
  };

  const handleSave = () => {
    console.log("=== ExcelEditor handleSave ===");
    console.log("onSave existe?", typeof onSave);
    console.log("Data à sauvegarder:", data);
    onSave(data);
    toast.success("Fichier sauvegardé avec succès");
  };

  const getCellStyle = (cell: Cell) => {
    const style: any = {
      textAlign: cell.style?.align || "left",
      backgroundColor: cell.style?.bgColor,
      color: cell.style?.textColor,
    };

    if (cell.style?.bold) style.fontWeight = "bold";
    if (cell.style?.italic) style.fontStyle = "italic";
    if (cell.style?.underline) style.textDecoration = "underline";

    return style;
  };

  // Helper pour obtenir la couleur de fond de manière sécurisée
  const getBgColor = () => {
    if (!selectedCell) return "none";
    const row = data[selectedCell.row];
    if (!row) return "none";
    const cell = row[selectedCell.col];
    if (!cell) return "none";
    return cell.style?.bgColor || "none";
  };

  // Helper pour obtenir la couleur de texte de manière sécurisée
  const getTextColor = () => {
    if (!selectedCell) return "none";
    const row = data[selectedCell.row];
    if (!row) return "none";
    const cell = row[selectedCell.col];
    if (!cell) return "none";
    return cell.style?.textColor || "none";
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="border-b bg-card">
          <div className="container mx-auto p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="h-6 w-6 text-green-600" />
                <div>
                  <h2 className="text-xl font-medium">{fileName}</h2>
                  <p className="text-sm text-muted-foreground">Éditeur Excel</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleSave}>
                  <Save className="mr-2 h-4 w-4" />
                  Sauvegarder
                </Button>
                <Button variant="outline" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 p-3 bg-secondary/50 rounded-lg mb-3">
              <div className="flex gap-1 border-r pr-2">
                <Button
                  size="sm"
                  variant={selectedCell && data[selectedCell.row]?.[selectedCell.col]?.style?.bold ? "default" : "ghost"}
                  onClick={() => {
                    if (selectedCell) {
                      handleCellStyle({ bold: !data[selectedCell.row]?.[selectedCell.col]?.style?.bold });
                    }
                  }}
                  disabled={!selectedCell}
                >
                  <Bold className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={selectedCell && data[selectedCell.row]?.[selectedCell.col]?.style?.italic ? "default" : "ghost"}
                  onClick={() => {
                    if (selectedCell) {
                      handleCellStyle({ italic: !data[selectedCell.row]?.[selectedCell.col]?.style?.italic });
                    }
                  }}
                  disabled={!selectedCell}
                >
                  <Italic className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={selectedCell && data[selectedCell.row]?.[selectedCell.col]?.style?.underline ? "default" : "ghost"}
                  onClick={() => {
                    if (selectedCell) {
                      handleCellStyle({ underline: !data[selectedCell.row]?.[selectedCell.col]?.style?.underline });
                    }
                  }}
                  disabled={!selectedCell}
                >
                  <Underline className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex gap-1 border-r pr-2">
                <Button
                  size="sm"
                  variant={selectedCell && data[selectedCell.row]?.[selectedCell.col]?.style?.align === "left" ? "default" : "ghost"}
                  onClick={() => handleCellStyle({ align: "left" })}
                  disabled={!selectedCell}
                >
                  <AlignLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={selectedCell && data[selectedCell.row]?.[selectedCell.col]?.style?.align === "center" ? "default" : "ghost"}
                  onClick={() => handleCellStyle({ align: "center" })}
                  disabled={!selectedCell}
                >
                  <AlignCenter className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={selectedCell && data[selectedCell.row]?.[selectedCell.col]?.style?.align === "right" ? "default" : "ghost"}
                  onClick={() => handleCellStyle({ align: "right" })}
                  disabled={!selectedCell}
                >
                  <AlignRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex gap-1 border-r pr-2">
                <Button size="sm" variant="ghost" onClick={handleCopy} disabled={!selectedCell}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={handlePaste} disabled={!selectedCell || !clipboard}>
                  <Scissors className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex gap-1 border-r pr-2">
                <Select
                  value={getBgColor()}
                  onValueChange={(value) => handleCellStyle({ bgColor: value === "none" ? undefined : value })}
                  disabled={!selectedCell}
                >
                  <SelectTrigger className="h-8 w-[120px]">
                    <SelectValue placeholder="Fond" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun</SelectItem>
                    <SelectItem value="#fee2e2">Rouge clair</SelectItem>
                    <SelectItem value="#dbeafe">Bleu clair</SelectItem>
                    <SelectItem value="#dcfce7">Vert clair</SelectItem>
                    <SelectItem value="#fef3c7">Jaune clair</SelectItem>
                    <SelectItem value="#f3e8ff">Violet clair</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select
                  value={getTextColor()}
                  onValueChange={(value) => handleCellStyle({ textColor: value === "none" ? undefined : value })}
                  disabled={!selectedCell}
                >
                  <SelectTrigger className="h-8 w-[120px]">
                    <SelectValue placeholder="Texte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun</SelectItem>
                    <SelectItem value="#000000">Noir</SelectItem>
                    <SelectItem value="#dc2626">Rouge</SelectItem>
                    <SelectItem value="#2563eb">Bleu</SelectItem>
                    <SelectItem value="#16a34a">Vert</SelectItem>
                    <SelectItem value="#ca8a04">Jaune</SelectItem>
                    <SelectItem value="#9333ea">Violet</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={addRow}>
                  <Plus className="mr-2 h-4 w-4" />
                  Ligne
                </Button>
                <Button size="sm" variant="outline" onClick={addColumn}>
                  <Plus className="mr-2 h-4 w-4" />
                  Colonne
                </Button>
                
                {/* Bouton Aide formules */}
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" className="ml-2">
                      <HelpCircle className="mr-2 h-4 w-4" />
                      Aide formules
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Calculator className="h-5 w-5 text-green-600" />
                        Guide des formules Excel
                      </DialogTitle>
                      <DialogDescription>
                        Toutes les formules disponibles avec exemples d'utilisation
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4 mt-4">
                      {AVAILABLE_FORMULAS.map((formula, index) => (
                        <Card key={index} className="p-4 hover:shadow-lg transition-shadow">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary">{formula.category}</Badge>
                              <h3 className="text-lg font-semibold">{formula.name}</h3>
                            </div>
                            <code className="text-sm bg-secondary px-2 py-1 rounded">
                              {formula.syntax}
                            </code>
                          </div>
                          
                          <p className="text-muted-foreground mb-2">
                            {formula.description}
                          </p>
                          
                          <div className="bg-secondary/50 p-3 rounded-lg">
                            <p className="text-sm font-medium mb-1">Exemple :</p>
                            <code className="text-sm text-green-600">{formula.example}</code>
                          </div>
                        </Card>
                      ))}
                      
                      <Card className="p-4 bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
                        <h3 className="font-semibold mb-2 flex items-center gap-2">
                          <HelpCircle className="h-4 w-4" />
                          Comment utiliser les formules ?
                        </h3>
                        <ul className="text-sm space-y-2 text-muted-foreground">
                          <li>✅ <strong>Tapez =</strong> dans une cellule pour commencer une formule</li>
                          <li>✅ Un <strong>menu de suggestions</strong> apparaîtra automatiquement</li>
                          <li>✅ Cliquez sur une formule pour l'insérer dans la cellule</li>
                          <li>✅ Complétez avec vos références de cellules (ex: A1:A10)</li>
                          <li>✅ Appuyez sur <strong>Entrée</strong> pour valider</li>
                        </ul>
                      </Card>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </div>

        {/* Spreadsheet */}
        <div className="flex-1 overflow-auto p-4 bg-secondary/20">
          <div className="inline-block min-w-full">
            <table className="border-collapse">
              <thead>
                <tr>
                  <th className="sticky top-0 left-0 z-20 bg-secondary border border-border w-12 h-8 text-xs font-medium"></th>
                  {columns.map((col, i) => (
                    <th
                      key={col}
                      className="sticky top-0 z-10 bg-secondary border border-border min-w-[120px] h-8 text-xs font-medium relative group"
                    >
                      <span>{col}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="absolute right-0 top-0 h-full w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => deleteColumn(i)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    <td className="sticky left-0 z-10 bg-secondary border border-border w-12 h-8 text-xs font-medium text-center relative group">
                      <span>{rowIndex + 1}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="absolute right-0 top-0 h-full w-full opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => deleteRow(rowIndex)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </td>
                    {row.map((cell, colIndex) => {
                      const cellKey = `${rowIndex}-${colIndex}`;
                      const isActive = activeCell?.row === rowIndex && activeCell?.col === colIndex;
                      
                      // Utiliser directement formulaBarValue si la cellule est active
                      let inputValue = "";
                      if (isActive) {
                        inputValue = formulaBarValue;
                      } else {
                        inputValue = cell.computedValue !== undefined ? String(cell.computedValue) : (cell.value || "");
                      }
                      
                      return (
                        <td
                          key={colIndex}
                          className={`border border-border p-0 ${
                            selectedCell?.row === rowIndex && selectedCell?.col === colIndex
                              ? "ring-2 ring-primary"
                              : ""
                          }`}
                          onClick={() => setSelectedCell({ row: rowIndex, col: colIndex })}
                        >
                          <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => {
                              const newValue = e.target.value;
                              console.log(`🔵 onChange cellule ${cellKey}: "${newValue}"`);
                              setFormulaBarValue(newValue);
                              console.log(`🟢 formulaBarValue mis à jour: "${newValue}"`);
                              
                              // Afficher les suggestions si on tape "="
                              if (newValue === "=" && !showFormulaSuggestions) {
                                const inputEl = inputRefs.current[cellKey];
                                if (inputEl) {
                                  const rect = inputEl.getBoundingClientRect();
                                  setSuggestionPosition({
                                    top: rect.bottom + window.scrollY,
                                    left: rect.left + window.scrollX,
                                  });
                                  setShowFormulaSuggestions(true);
                                }
                              } else if (!newValue.startsWith("=")) {
                                setShowFormulaSuggestions(false);
                              }
                            }}
                            onFocus={() => {
                              console.log(`Focus sur cellule ${cellKey}`, cell);
                              setActiveCell({ row: rowIndex, col: colIndex });
                              setSelectedCell({ row: rowIndex, col: colIndex });
                              setFormulaBarValue(cell.formula || cell.value || "");
                            }}
                            onBlur={() => {
                              console.log(`Blur sur cellule ${cellKey}, valeur:`, formulaBarValue);
                              // Capturer les valeurs immédiatement avant le timeout
                              const valueToSave = formulaBarValue;
                              const currentValue = cell.formula || cell.value || "";
                              const currentRow = rowIndex;
                              const currentCol = colIndex;
                              
                              // Délai pour permettre le clic sur les suggestions
                              setTimeout(() => {
                                if (valueToSave !== currentValue) {
                                  console.log(`Sauvegarde: "${valueToSave}" (avant: "${currentValue}")`);
                                  handleCellChange(currentRow, currentCol, valueToSave);
                                }
                                // Ne pas réinitialiser activeCell ici, il sera mis à jour par le prochain focus
                                setShowFormulaSuggestions(false);
                              }, 150);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                handleCellChange(rowIndex, colIndex, formulaBarValue);
                                setActiveCell(null);
                                setShowFormulaSuggestions(false);
                                e.currentTarget.blur();
                              } else if (e.key === "Escape") {
                                setActiveCell(null);
                                setFormulaBarValue("");
                                setShowFormulaSuggestions(false);
                                e.currentTarget.blur();
                              }
                            }}
                            className="w-full h-8 px-2 border-0 bg-transparent outline-none focus:ring-0 text-sm"
                            style={{
                              textAlign: cell.style?.align || "left",
                              backgroundColor: cell.style?.bgColor,
                              color: cell.style?.textColor,
                              fontWeight: cell.style?.bold ? "bold" : "normal",
                              fontStyle: cell.style?.italic ? "italic" : "normal",
                              textDecoration: cell.style?.underline ? "underline" : "none",
                            }}
                            ref={(ref) => {
                              if (ref) {
                                inputRefs.current[cellKey] = ref;
                              }
                            }}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t bg-card p-2">
          <div className="container mx-auto flex items-center justify-between text-sm text-muted-foreground">
            <div>
              {data.length} lignes × {columns.length} colonnes
              {selectedCell && ` · Cellule ${columns[selectedCell.col]}${selectedCell.row + 1}`}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost">
                <Download className="mr-2 h-4 w-4" />
                Exporter
              </Button>
            </div>
          </div>
        </div>
        
        {/* Menu de suggestions de formules */}
        <AnimatePresence>
          {showFormulaSuggestions && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="fixed z-[60] bg-card border border-border rounded-lg shadow-2xl p-2 w-[400px]"
              style={{
                top: `${suggestionPosition.top}px`,
                left: `${suggestionPosition.left}px`,
              }}
              onMouseDown={(e) => e.preventDefault()} // Empêche le blur de l'input
            >
              <div className="flex items-center gap-2 mb-3 pb-2 border-b">
                <Calculator className="h-4 w-4 text-green-600" />
                <h4 className="font-semibold text-sm">Formules Excel disponibles</h4>
              </div>
              
              <div className="space-y-1 max-h-[400px] overflow-y-auto">
                {AVAILABLE_FORMULAS.filter(f => f.name !== "Opérations").map((formula, index) => (
                  <button
                    key={index}
                    className="w-full text-left p-3 rounded-md hover:bg-secondary transition-colors group"
                    onClick={() => {
                      if (activeCell) {
                        setFormulaBarValue(`=${formula.name}(`);
                        setShowFormulaSuggestions(false);
                        // Refocus sur l'input
                        const key = `${activeCell.row}-${activeCell.col}`;
                        setTimeout(() => {
                          inputRefs.current[key]?.focus();
                        }, 100);
                      }
                    }}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <Check className="h-3 w-3 text-green-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="font-semibold text-sm">{formula.name}</span>
                        <Badge variant="outline" className="text-xs">{formula.category}</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground ml-5">
                      {formula.description}
                    </p>
                    <code className="text-xs text-green-600 ml-5 block mt-1">
                      {formula.example.split(" →")[0]}
                    </code>
                  </button>
                ))}
                
                {/* Section opérations mathématiques */}
                <div className="border-t pt-2 mt-2">
                  <button
                    className="w-full text-left p-3 rounded-md hover:bg-secondary transition-colors group"
                    onClick={() => {
                      if (activeCell) {
                        setFormulaBarValue("=");
                        setShowFormulaSuggestions(false);
                        const key = `${activeCell.row}-${activeCell.col}`;
                        setTimeout(() => {
                          inputRefs.current[key]?.focus();
                        }, 100);
                      }
                    }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Check className="h-3 w-3 text-green-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <span className="font-semibold text-sm">Opérations mathématiques</span>
                      <Badge variant="outline" className="text-xs">Mathématiques</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground ml-5">
                      Opérations de base : +, -, *, /, %
                    </p>
                    <code className="text-xs text-green-600 ml-5 block mt-1">
                      =A1+A2 ou =A1*2
                    </code>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}