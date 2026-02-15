/**
 * Utilitaire de logging sécurisé
 * Masque les données sensibles (PII) et écrit dans LOG_DIAGNOSTIC.md
 * Règle 1300 : Ne jamais afficher d'emails, tokens ou mots de passe
 */

/**
 * Masque les données sensibles dans un message
 */
function maskPII(message: string): string {
  // Masquer les emails
  message = message.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL_MASQUÉ]');
  
  // Masquer les tokens JWT (format: eyJ...)
  message = message.replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[TOKEN_MASQUÉ]');
  
  // Masquer les mots de passe (si mentionnés)
  message = message.replace(/password[=:]\s*[^\s,}]+/gi, 'password=[MASQUÉ]');
  
  // Masquer les IDs utilisateur complets (garder seulement les 4 premiers caractères)
  message = message.replace(/\b([a-f0-9]{4})[a-f0-9]{28,}\b/g, '$1...');
  
  return message;
}

/**
 * Écrit un log sécurisé dans LOG_DIAGNOSTIC.md
 */
async function writeToDiagnosticLog(
  type: 'error' | 'warning' | 'info',
  message: string,
  details?: string
): Promise<void> {
  try {
    const timestamp = new Date().toISOString();
    const maskedMessage = maskPII(message);
    const maskedDetails = details ? maskPII(details) : '';
    
    const logEntry = `\n## ${timestamp} - ${type.toUpperCase()}\n${maskedMessage}\n${maskedDetails ? `\n${maskedDetails}\n` : ''}---\n`;
    
    // En production, on pourrait utiliser une API pour écrire dans le fichier
    // Pour l'instant, on stocke dans localStorage pour que DiagnosticCenter puisse le récupérer
    if (typeof window !== 'undefined') {
      const existingLogs = localStorage.getItem('diagnostic_logs') || '';
      const newLogs = existingLogs + logEntry;
      // Limiter à 50KB pour éviter de saturer localStorage
      if (newLogs.length > 50000) {
        const truncated = newLogs.slice(-40000);
        localStorage.setItem('diagnostic_logs', truncated);
      } else {
        localStorage.setItem('diagnostic_logs', newLogs);
      }
    }
  } catch (error) {
    // En cas d'erreur, on ne fait rien pour éviter une boucle infinie
  }
}

/**
 * Convertit un objet d'erreur en texte lisible
 */
function serializeError(error: unknown): string {
  if (error instanceof Error) {
    return `${error.message}${error.stack ? `\n${error.stack}` : ''}`;
  }
  
  if (typeof error === 'object' && error !== null) {
    try {
      return JSON.stringify(error, null, 2);
    } catch {
      return String(error);
    }
  }
  
  return String(error);
}

/**
 * Logger sécurisé pour les erreurs
 */
export async function logError(message: string, error?: unknown): Promise<void> {
  // Convertir l'erreur en texte lisible (éviter [object Object])
  const errorText = error ? serializeError(error) : '';
  const errorMessage = error instanceof Error ? error.message : (errorText || '');
  const details = error instanceof Error ? (error.stack || errorText) : errorText;
  
  await writeToDiagnosticLog('error', message, details || errorMessage);
  
  // En développement uniquement, on peut afficher dans la console (sans PII)
  if (import.meta.env.DEV) {
    const maskedMessage = maskPII(message);
    const maskedError = errorText ? maskPII(errorText) : '';
    console.error(`[ERROR] ${maskedMessage}`, maskedError || '');
  }
}

/**
 * Logger sécurisé pour les warnings
 */
export async function logWarning(message: string, details?: string): Promise<void> {
  await writeToDiagnosticLog('warning', message, details);
  
  if (import.meta.env.DEV) {
    const maskedMessage = maskPII(message);
    console.warn(`[WARN] ${maskedMessage}`, details ? maskPII(details) : '');
  }
}

/**
 * Logger sécurisé pour les infos (utilisé uniquement pour les erreurs critiques dans catch)
 */
export async function logInfo(message: string, details?: string): Promise<void> {
  // On n'écrit pas les infos dans le log, seulement les erreurs/warnings
  if (import.meta.env.DEV) {
    const maskedMessage = maskPII(message);
    // Pas de console.log en production
  }
}

/**
 * Vérifie si une donnée est valide (non null, non vide)
 */
export function validateData<T>(data: T | null | undefined, entityName: string): { isValid: boolean; error?: { message: string } } {
  if (data === null || data === undefined) {
    return {
      isValid: false,
      error: { message: `${entityName} est null ou undefined` }
    };
  }
  
  if (Array.isArray(data) && data.length === 0) {
    return {
      isValid: false,
      error: { message: `${entityName} est un tableau vide` }
    };
  }
  
  if (typeof data === 'object' && Object.keys(data).length === 0) {
    return {
      isValid: false,
      error: { message: `${entityName} est un objet vide` }
    };
  }
  
  return { isValid: true };
}
