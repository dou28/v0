/**
 * Génération du rapport d'inspection (90 points) en PDF.
 */
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { INSPECTION_SECTIONS, INSPECTION_POINTS, getInspectionScore } from "./inspectionPoints";
import type { InspectionResult } from "@/types/inspection";
import type { OccasionCar } from "@/types/occasion";

const STATUS_LABELS: Record<string, string> = {
  validated: "Validé",
  to_watch: "À surveiller",
  urgent: "Urgent",
};

/**
 * Génère un PDF de rapport d'inspection pour un véhicule.
 * @param car Véhicule concerné
 * @param result Résultat des 90 points
 * @returns Blob du PDF
 */
export function generateInspectionPdf(car: OccasionCar, result: InspectionResult): Blob {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const { score, hasUrgent } = getInspectionScore(result);

  // En-tête
  doc.setFontSize(18);
  doc.text("Rapport d'inspection – 90 points de contrôle", 14, 20);
  doc.setFontSize(11);
  doc.text(`${car.make} ${car.model} – ${car.year} – ${car.mileage?.toLocaleString("fr-FR") ?? "—"} km`, 14, 28);
  doc.text(`Généré le ${new Date().toLocaleDateString("fr-FR", { dateStyle: "long" })}`, 14, 34);
  doc.setFontSize(10);
  doc.text(`Score inspection : ${score}/100${hasUrgent ? " – Au moins un point urgent" : ""}`, 14, 40);

  let y = 48;

  for (const section of INSPECTION_SECTIONS) {
    const points = INSPECTION_POINTS.filter((p) => p.section === section.id);
    if (points.length === 0) continue;

    doc.setFontSize(12);
    doc.text(section.label, 14, y);
    y += 6;

    const rows = points.map((p) => [
      p.label,
      result[p.id] ? STATUS_LABELS[result[p.id]] ?? "—" : "—",
    ]);

    autoTable(doc, {
      startY: y,
      head: [["Point de contrôle", "Statut"]],
      body: rows,
      theme: "grid",
      headStyles: { fillColor: [60, 60, 60], fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      columnStyles: { 0: { cellWidth: 120 }, 1: { cellWidth: 40 } },
      margin: { left: 14 },
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    y = (finalY ?? y) + 8;

    if (y > 270) {
      doc.addPage();
      y = 20;
    }
  }

  return doc.output("blob");
}

/**
 * Télécharge le rapport d'inspection en PDF.
 */
export function downloadInspectionPdf(car: OccasionCar, result: InspectionResult): void {
  const blob = generateInspectionPdf(car, result);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Inspection_${car.make}_${car.model}_${car.year}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
