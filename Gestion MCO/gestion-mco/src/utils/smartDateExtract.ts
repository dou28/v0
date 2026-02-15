/**
 * smartDateExtract - Extraction intelligente de dates françaises
 * Règle 2000 : Gère les formats français (JJ-MM-AAAA) et extrait la date de fin
 * Ex: "13-11-21 au 13-11-26" -> "2026-11-13" (format ISO)
 */

/**
 * Convertit un numéro de série Excel en date ISO
 * Excel compte les jours depuis le 1er janvier 1900
 */
function excelSerialToDate(serial: number): string {
  // Excel compte depuis le 1er janvier 1900, mais a un bug : il considère 1900 comme année bissextile
  // Donc on doit soustraire 1 jour pour les dates après le 28 février 1900
  const excelEpoch = new Date(1899, 11, 30); // 30 décembre 1899
  const date = new Date(excelEpoch.getTime() + (serial - 1) * 24 * 60 * 60 * 1000);
  
  // Correction pour le bug Excel (1900 n'était pas bissextile)
  if (serial > 59) {
    date.setTime(date.getTime() - 24 * 60 * 60 * 1000);
  }
  
  // Formater en ISO (YYYY-MM-DD)
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Convertit une date au format français (JJ-MM-AA ou JJ-MM-AAAA) en format ISO (YYYY-MM-DD)
 * Gère les années à 2 chiffres (assume 2000+)
 * CORRECTION: Gère correctement les dates courtes (13-11-26 -> 2026-11-13)
 */
function normalizeDateToISO(dateStr: string): string {
  const cleaned = dateStr.trim();
  
  // Pattern: DD-MM-YY ou DD-MM-YYYY ou DD/MM/YY ou DD/MM/YYYY
  const datePattern = /(\d{1,2})[-\/](\d{1,2})[-\/](\d{2,4})/;
  const match = cleaned.match(datePattern);
  
  if (!match) {
    // Si pas de pattern de date, essayer de parser comme un nombre Excel
    // MAIS uniquement si c'est un nombre pur (pas de tirets, pas de caractères)
    // Un numéro Excel valide est généralement > 1000 (pour éviter les confusions avec des dates courtes)
    const isPureNumber = /^\d+$/.test(cleaned);
    if (isPureNumber) {
      const numericValue = parseFloat(cleaned);
      if (!isNaN(numericValue) && numericValue > 1000 && numericValue < 1000000 && Number.isInteger(numericValue)) {
        try {
          const excelDate = excelSerialToDate(numericValue);
          console.log(`[DEBUG] 📅 normalizeDateToISO: "${cleaned}" parsé comme numéro Excel ${numericValue} → "${excelDate}"`);
          return excelDate;
        } catch (e) {
          console.warn(`[WARN] normalizeDateToISO: échec parsing Excel pour "${cleaned}":`, e);
          return cleaned; // Retourner tel quel si échec
        }
      }
    }
    console.warn(`[WARN] normalizeDateToISO: pas de pattern de date trouvé pour "${cleaned}"`);
    return cleaned; // Retourner tel quel si pas de pattern
  }
  
  let day = parseInt(match[1], 10);
  let month = parseInt(match[2], 10);
  let year = parseInt(match[3], 10);
  
  // Gérer les années à 2 chiffres (assumer 2000+)
  if (year < 100) {
    year = 2000 + year;
  }
  
  // Validation des valeurs
  if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > 2100) {
    console.warn(`[WARN] Date invalide détectée: ${day}-${month}-${year}, retour de la chaîne originale: "${cleaned}"`);
    return cleaned;
  }
  
  // Formater en ISO (YYYY-MM-DD)
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  console.log(`[DEBUG] 📅 normalizeDateToISO: "${cleaned}" → "${isoDate}" (day=${day}, month=${month}, year=${year})`);
  return isoDate;
}

/**
 * Extrait la date de fin d'une plage de dates (ex: "13-11-21 au 13-11-26" -> "2026-11-13")
 * CORRECTION: Cherche ' au ' et garde ce qui est APRÈS, puis convertit en format ISO
 * Gère aussi les numéros Excel (ex: 47226 -> "2029-01-01")
 * 
 * @param dateString - Chaîne ou nombre contenant potentiellement une plage de dates ou un numéro Excel
 * @returns Date au format ISO (YYYY-MM-DD) ou null si invalide
 */
export function smartDateExtract(dateString: string | number | null | undefined): string | null {
  if (dateString === null || dateString === undefined) return null;
  
  // CORRECTION: Gérer les numéros Excel directement (ex: 47226, 47370, 47352)
  if (typeof dateString === 'number') {
    const numericValue = dateString;
    // Vérifier si c'est un numéro de série Excel valide (entre 1 et 1000000)
    if (numericValue > 1 && numericValue < 1000000 && Number.isInteger(numericValue)) {
      try {
        return excelSerialToDate(numericValue);
      } catch {
        return null;
      }
    }
    return null; // Nombre invalide
  }
  
  const str = String(dateString).trim();
  if (!str) return null;
  
  // CORRECTION: Chercher d'abord ' au ' AVANT de vérifier les numéros Excel
  // Car "13-11-21 au 13-11-26" doit être traité comme une plage de dates, pas comme un numéro Excel
  const auIndex = str.toLowerCase().indexOf(' au ');
  
  if (auIndex !== -1) {
    // Prendre ce qui est APRÈS ' au '
    const afterAu = str.substring(auIndex + 4).trim();
    console.log(`[DEBUG] 📅 smartDateExtract: trouvé " au " dans "${str}", partie après " au ": "${afterAu}"`);
    if (afterAu) {
      // Convertir en format ISO (ne pas traiter comme numéro Excel si c'est une date)
      const result = normalizeDateToISO(afterAu);
      console.log(`[DEBUG] 📅 smartDateExtract: résultat final "${str}" → "${result}"`);
      return result;
    }
  }
  
  // CORRECTION: Vérifier si c'est un numéro de série Excel UNIQUEMENT si ce n'est pas une date au format DD-MM-YY
  // Un numéro Excel valide est généralement > 1000 (pour éviter les confusions avec des dates courtes)
  const datePattern = /(\d{1,2})[-\/](\d{1,2})[-\/](\d{2,4})/;
  const hasDatePattern = datePattern.test(str);
  
  if (!hasDatePattern) {
    // Si pas de pattern de date, essayer de parser comme un nombre Excel
    const numericValue = parseFloat(str);
    if (!isNaN(numericValue) && numericValue > 1000 && numericValue < 1000000 && Number.isInteger(numericValue)) {
      try {
        const excelDate = excelSerialToDate(numericValue);
        console.log(`[DEBUG] 📅 smartDateExtract: "${str}" parsé comme numéro Excel ${numericValue} → "${excelDate}"`);
        return excelDate;
      } catch {
        // Si la conversion échoue, continuer avec le traitement normal
      }
    }
  }
  
  // Si pas de ' au ' et pas de numéro Excel, retourner la date originale convertie en ISO
  const result = normalizeDateToISO(str);
  console.log(`[DEBUG] 📅 smartDateExtract: pas de " au ", résultat "${str}" → "${result}"`);
  return result;
}

/**
 * Vérifie si une chaîne contient un chiffre (pour détection Taxi)
 */
export function containsDigit(str: string | null | undefined): boolean {
  if (!str) return false;
  return /\d/.test(String(str));
}
