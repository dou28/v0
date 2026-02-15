/**
 * Affiche un message de bienvenue stylé dans la console
 */

const LOGO = `
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   🚗  SYSTÈME DE GESTION DE VÉHICULES                         ║
║                                                                ║
║   Version 2.0 - Authentification Complète + Diagnostics       ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
`;

const TOOLS = `
🔧 OUTILS DE DEBUG DISPONIBLES :
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 DIAGNOSTIC :
  • systemCheck()         - Vérification complète du système
  • debugToken()          - Analyse détaillée du token JWT
  • openTokenDiagnostic() - Interface web de diagnostic

🔧 RÉPARATION :
  • repairSession()       - Réparer la session active
  • softReset()           - Déconnexion + rechargement
  • emergencyReset()      - Reset complet (destructif)

📖 AIDE :
  • Type "help()" dans la console pour plus d'informations
  • Consultez /DEBUG_GUIDE.md pour le guide complet

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

function displayWelcome() {
  // Ne pas effacer la console pour garder les logs importants
  // console.clear();
  
  // Afficher le logo
  console.log('%c' + LOGO, 'color: #4CAF50; font-weight: bold;');
  
  // Afficher les outils
  console.log('%c' + TOOLS, 'color: #2196F3;');
  
  // Afficher le statut du système
  console.log('%c✅ Système initialisé avec succès', 'color: #4CAF50; font-size: 14px; font-weight: bold;');
  console.log('%c⏳ Chargement de l\'application...', 'color: #FF9800; font-size: 12px;');
  console.log('');
}

export function help() {
  console.log('%c📖 AIDE - COMMANDES DISPONIBLES', 'color: #2196F3; font-size: 16px; font-weight: bold;');
  console.log('');
  
  console.log('%c🔍 DIAGNOSTIC', 'color: #4CAF50; font-size: 14px; font-weight: bold;');
  console.log('  systemCheck()         - Vérifie session, token, serveur, organisations');
  console.log('  debugToken()          - Affiche tous les détails du token JWT');
  console.log('  openTokenDiagnostic() - Ouvre une page web avec le diagnostic complet');
  console.log('  openDiagnostic()      - Ouvre la page de diagnostic générale');
  console.log('');
  
  console.log('%c🔧 RÉPARATION', 'color: #FF9800; font-size: 14px; font-weight: bold;');
  console.log('  repairSession()       - Tente de réparer la session (vérifie + rafraîchit)');
  console.log('  forceRefreshToken()   - Force le rafraîchissement du token');
  console.log('  softReset()           - Déconnexion propre + rechargement de la page');
  console.log('  emergencyReset()      - ⚠️  Reset complet (efface tout)');
  console.log('  forceLogout()         - Déconnexion forcée avec nettoyage');
  console.log('');
  
  console.log('%c📊 SCÉNARIOS COURANTS', 'color: #9C27B0; font-size: 14px; font-weight: bold;');
  console.log('  Erreur 401 JWT :');
  console.log('    1. debugToken()');
  console.log('    2. repairSession()');
  console.log('    3. Si ça ne marche pas: softReset()');
  console.log('');
  console.log('  Impossible de se connecter :');
  console.log('    1. systemCheck()');
  console.log('    2. emergencyReset()');
  console.log('');
  console.log('  Token expiré :');
  console.log('    1. repairSession() (rafraîchit automatiquement)');
  console.log('');
  
  console.log('%c📚 DOCUMENTATION', 'color: #607D8B; font-size: 14px; font-weight: bold;');
  console.log('  Guide complet : /DEBUG_GUIDE.md');
  console.log('  Résumé des corrections : /CORRECTIONS_SUMMARY.md');
  console.log('');
}

// Export uniquement - l'initialisation globale est gérée par initDebugTools.ts