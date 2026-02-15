#!/bin/bash
# Script de déploiement de l'Edge Function cleanup-test-data

echo "🚀 Déploiement de l'Edge Function cleanup-test-data..."

# Vérifier que Supabase CLI est installé
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI n'est pas installé"
    echo "Installez-le avec: npm install -g supabase"
    exit 1
fi

# Déployer la fonction
supabase functions deploy cleanup-test-data

if [ $? -eq 0 ]; then
    echo "✅ Edge Function déployée avec succès!"
    echo "💡 La fonction est maintenant disponible à: https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-test-data"
else
    echo "❌ Erreur lors du déploiement"
    exit 1
fi
