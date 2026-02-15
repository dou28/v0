import { useState } from 'react';

/**
 * ========================================
 * RÈGLE FORMATAGE-DONNEES-STANDARD
 * ========================================
 */

/**
 * Formate un montant en euros sans zéros superflus
 * Règle: 0318.92 → 318,92 € (pas de 0 en tête)
 * @param value - Montant (number ou string)
 * @returns Montant formaté (ex: "318,92")
 */
export function formatMontant(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0';
  const num = typeof value === 'string' ? parseFloat(String(value).replace(/\s/g, '').replace(',', '.')) : Number(value);
  if (isNaN(num)) return '0';
  return num.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    minimumIntegerDigits: 1,
  });
}

/**
 * Formate un kilométrage avec espace insécable comme séparateur de milliers
 * Règle: 29052 → 29 052, 458258 → 458 258
 * @param km - Kilométrage (number ou string)
 * @returns Kilométrage formaté avec espaces insécables (\u00A0)
 */
export function formatKilometrage(km: number | string | null | undefined): string {
  if (km === null || km === undefined || km === '') return '';
  
  const num = typeof km === 'string' ? parseInt(km.replace(/\s/g, '')) : km;
  if (isNaN(num)) return '';
  
  // Utiliser Intl.NumberFormat avec espace insécable personnalisé
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

/**
 * Formate un NOM DE FAMILLE en MAJUSCULES complètes
 * Règle: Dupont → DUPONT
 * @param nom - Nom de famille
 * @returns Nom en MAJUSCULES
 */
export function formatNomFamille(nom: string): string {
  if (!nom) return '';
  return nom.trim().toUpperCase();
}

/**
 * Formate un texte en Title Case (majuscule à chaque mot)
 * Règle: moteur diesel turbo → Moteur Diesel Turbo
 * @param text - Texte à formater
 * @returns Texte en Title Case
 */
export function formatTitleCase(text: string): string {
  if (!text) return '';
  
  return text
    .trim()
    .toLowerCase()
    .split(' ')
    .map(word => {
      if (word.length === 0) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * ANCIENNE FONCTION (DÉPRÉCIÉ - Utiliser formatTitleCase à la place)
 * @deprecated Utiliser formatTitleCase() pour Title Case ou formatNomFamille() pour MAJUSCULES
 */
export function formatName(text: string): string {
  return formatTitleCase(text);
}

/**
 * Formate un nom complet (Prénom en Title Case + NOM en MAJUSCULES)
 * Règle: jean dupont → Jean DUPONT
 * @param firstName - Prénom
 * @param lastName - Nom de famille
 * @returns Nom complet formaté
 */
export function formatFullName(firstName: string, lastName: string): string {
  const formattedFirst = formatTitleCase(firstName);
  const formattedLast = formatNomFamille(lastName);
  return `${formattedFirst} ${formattedLast}`.trim();
}

/**
 * Fonction pour capitaliser uniquement la première lettre
 * @param text - Le texte à capitaliser
 * @returns Le texte avec la première lettre en majuscule
 */
export function capitalizeFirst(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

/**
 * Fonction pour formater une immatriculation française
 * @param immat - L'immatriculation
 * @returns L'immatriculation formatée en majuscules
 */
export function formatImmatriculation(immat: string): string {
  if (!immat) return '';
  return immat.trim().toUpperCase().replace(/\s+/g, '-');
}

/**
 * Fonction pour formater une date en français (DD/MM/YYYY)
 * @param date - Date à formater (string, Date, ou null/undefined)
 * @returns Date formatée en français ou chaîne vide si invalide
 */
export function formatDateFr(date: string | Date | null | undefined): string {
  if (!date) return '';
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return '';
    
    return dateObj.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return '';
  }
}

/**
 * Fonction pour formater une date avec l'heure en français (DD/MM/YYYY HH:MM)
 * @param date - Date à formater (string, Date, ou null/undefined)
 * @returns Date et heure formatées en français ou chaîne vide si invalide
 */
export function formatDateTimeFr(date: string | Date | null | undefined): string {
  if (!date) return '';
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return '';
    
    return dateObj.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

/**
 * Fonction pour formater une date courte en français (DD/MM)
 * @param date - Date à formater (string, Date, ou null/undefined)
 * @returns Date courte formatée en français ou chaîne vide si invalide
 */
export function formatDateShortFr(date: string | Date | null | undefined): string {
  if (!date) return '';
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return '';
    
    return dateObj.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit'
    });
  } catch {
    return '';
  }
}

/**
 * Fonction pour formater une date avec le mois en lettres (DD mois YYYY)
 * @param date - Date à formater (string, Date, ou null/undefined)
 * @returns Date formatée avec mois en lettres ou chaîne vide si invalide
 */
export function formatDateLongFr(date: string | Date | null | undefined): string {
  if (!date) return '';
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return '';
    
    return dateObj.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return '';
  }
}

/**
 * Hook personnalisé pour formater automatiquement les inputs
 * @param initialValue - Valeur initiale
 * @param formatType - Type de formatage ('name', 'immat', 'capitalize')
 */
export function useFormattedInput(initialValue: string = '', formatType: 'name' | 'immat' | 'capitalize' = 'name') {
  const [value, setValue] = useState(initialValue);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    
    // Appliquer le formatage selon le type
    let formatted: string;
    switch (formatType) {
      case 'name':
        formatted = formatName(rawValue);
        break;
      case 'immat':
        formatted = formatImmatriculation(rawValue);
        break;
      case 'capitalize':
        formatted = capitalizeFirst(rawValue);
        break;
      default:
        formatted = rawValue;
    }
    
    setValue(formatted);
  };

  const reset = () => setValue(initialValue);

  return {
    value,
    onChange: handleChange,
    reset,
    setValue,
  };
}
