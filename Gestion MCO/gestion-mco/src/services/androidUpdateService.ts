/**
 * Service de mise à jour OTA (Over-The-Air) pour Android
 * Vérifie les mises à jour depuis GitHub Releases et télécharge automatiquement
 */

interface GitHubRelease {
  tag_name: string;
  name: string;
  published_at: string;
  assets: Array<{
    id: number;
    name: string;
    browser_download_url: string;
    size: number;
  }>;
}

interface UpdateInfo {
  version: string;
  downloadUrl: string;
  releaseUrl: string;
  publishedAt: string;
  size: number;
}

/**
 * Vérifie si on est sur Android/Capacitor
 */
export function isAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  
  const capacitor = (window as any).Capacitor;
  return capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent);
}

/**
 * Récupère la version actuelle de l'application
 */
export function getCurrentVersion(): string {
  // Essayer de récupérer depuis package.json via un import dynamique ou depuis Capacitor
  // Pour l'instant, on utilise une constante, mais idéalement on devrait lire depuis package.json
  return '0.1.31'; // À mettre à jour manuellement ou via un script de build
}

/**
 * Compare deux versions (format: "0.1.31")
 * Retourne: -1 si v1 < v2, 0 si v1 === v2, 1 si v1 > v2
 */
export function compareVersions(v1: string, v2: string): number {
  const parseVersion = (v: string) => {
    return v.replace(/^v/, '').split('.').map(Number);
  };

  const parts1 = parseVersion(v1);
  const parts2 = parseVersion(v2);
  const maxLength = Math.max(parts1.length, parts2.length);

  for (let i = 0; i < maxLength; i++) {
    const part1 = parts1[i] || 0;
    const part2 = parts2[i] || 0;
    
    if (part1 < part2) return -1;
    if (part1 > part2) return 1;
  }

  return 0;
}

/**
 * Récupère la dernière release depuis GitHub
 */
export async function getLatestRelease(): Promise<GitHubRelease | null> {
  try {
    const response = await fetch(
      'https://api.github.com/repos/dou28/Gestion-Marchand-CO-Final/releases/latest',
      {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
        },
      }
    );

    if (!response.ok) {
      await logError('[Android Update] Erreur récupération release', new Error(response.statusText));
      return null;
    }

    const release: GitHubRelease = await response.json();
    return release;
  } catch (error) {
    await logError('[Android Update] Erreur lors de la vérification', error);
    return null;
  }
}

/**
 * Trouve le fichier APK dans les assets d'une release
 */
export function findApkAsset(release: GitHubRelease): UpdateInfo | null {
  const apkAsset = release.assets.find(asset => 
    asset.name.toLowerCase().endsWith('.apk') && 
    !asset.name.toLowerCase().includes('blockmap')
  );

  if (!apkAsset) {
    // Pas de log warning pour les releases sans APK (normal)
    return null;
  }

  return {
    version: release.tag_name.replace(/^v/, ''),
    downloadUrl: apkAsset.browser_download_url,
    releaseUrl: `https://github.com/dou28/Gestion-Marchand-CO-Final/releases/tag/${release.tag_name}`,
    publishedAt: release.published_at,
    size: apkAsset.size,
  };
}

/**
 * Vérifie si une mise à jour est disponible
 */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  if (!isAndroid()) {
    return null; // Pas sur Android, pas de vérification
  }

  const currentVersion = getCurrentVersion();
  const latestRelease = await getLatestRelease();

  if (!latestRelease) {
    return null;
  }

  const latestVersion = latestRelease.tag_name.replace(/^v/, '');
  
  // Comparer les versions
  if (compareVersions(currentVersion, latestVersion) < 0) {
    // Une nouvelle version est disponible
    const updateInfo = findApkAsset(latestRelease);
    return updateInfo;
  }

  return null; // Pas de mise à jour disponible
}

/**
 * Ouvre le lien de téléchargement de l'APK dans le navigateur
 * Sur Android, cela déclenchera le téléchargement
 */
export function downloadUpdate(downloadUrl: string): void {
  if (typeof window !== 'undefined') {
    window.open(downloadUrl, '_blank');
  }
}

/**
 * Ouvre la page de release GitHub
 */
export function openReleasePage(releaseUrl: string): void {
  if (typeof window !== 'undefined') {
    window.open(releaseUrl, '_blank');
  }
}
