/**
 * Rapport technique structuré pour Cursor (réparation par IA).
 * Inclut le fichier fautif (chemin + extrait) et l'erreur exacte.
 */

export interface FailedTestInfo {
  name: string;
  message: string;
  errorCode?: string;
  phase: "Cloud" | "Data" | "Build" | "Security";
}

export interface RepairAttempt {
  action: string;
  error?: unknown;
}

function maskPII(text: string): string {
  return text
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, "[EMAIL_MASQUÉ]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[TOKEN_MASQUÉ]")
    .replace(/\b([a-f0-9]{4})[a-f0-9]{28,}\b/g, "$1...");
}

function serializeError(error: unknown): string {
  if (error instanceof Error) {
    return maskPII(`${error.message}${error.stack ? `\n${error.stack}` : ""}`);
  }
  if (typeof error === "object" && error !== null) {
    try {
      return maskPII(JSON.stringify(error, null, 2));
    } catch {
      return String(error);
    }
  }
  return String(error);
}

/**
 * Génère un rapport markdown pour Cursor avec fichier fautif et erreur exacte.
 */
export function buildCursorReport(
  failedTest: FailedTestInfo,
  repairAttempted?: RepairAttempt,
  faultyFilePath?: string,
  faultyFileSnippet?: string
): string {
  const now = new Date().toISOString();
  const sections: string[] = [];

  sections.push(`## Rapport Diagnostic Fleet-Mind OS — ${now}\n`);
  sections.push(`### Test en échec\n- **Nom :** ${failedTest.name}`);
  sections.push(`- **Phase :** ${failedTest.phase}`);
  sections.push(`- **Message :** ${maskPII(failedTest.message)}`);
  if (failedTest.errorCode) sections.push(`- **Code erreur :** ${failedTest.errorCode}`);

  if (repairAttempted) {
    sections.push(`\n### Action tentée\n${repairAttempted.action}`);
    if (repairAttempted.error) {
      sections.push(`\n### Erreur lors de la réparation\n\`\`\`\n${serializeError(repairAttempted.error)}\n\`\`\``);
    }
  }

  if (faultyFilePath || faultyFileSnippet) {
    sections.push(`\n### Fichier concerné\n\`${faultyFilePath ?? "—"}\`\n`);
    if (faultyFileSnippet) {
      sections.push("```\n" + faultyFileSnippet.slice(0, 2000) + (faultyFileSnippet.length > 2000 ? "\n... (tronqué)" : "") + "\n```\n");
    }
  }

  sections.push("\n### Environnement\n- Supabase (project ref dans .env)\n- Edge Function vehicle-history-sheet si test Cloud");
  sections.push("\n### Prompt pour Cursor\nEn te basant sur ce rapport (fichier fautif + erreur exacte ci-dessus), propose la correction (SQL, RPC ou code) pour rétablir le diagnostic au vert.");

  return sections.join("\n");
}
