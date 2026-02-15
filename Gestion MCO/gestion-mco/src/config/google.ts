// Configuration Google OAuth
// IMPORTANT: Remplacez cette valeur par votre propre Client ID
// Obtenez-le sur: https://console.cloud.google.com/apis/credentials

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || 
  '933607812850-fhlombafsoelnihi48g0c3i27ep5neu1.apps.googleusercontent.com';

// Scopes nécessaires pour l'accès à Google Drive
export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
].join(' ');
