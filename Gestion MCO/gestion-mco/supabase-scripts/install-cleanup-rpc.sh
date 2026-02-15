#!/bin/bash
# Script bash pour installer automatiquement la fonction RPC cleanup_test_data()
# Utilise le Supabase CLI pour exécuter le SQL

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SQL_FILE="$SCRIPT_DIR/cleanup-test-data-rpc.sql"

echo "📋 Installation de la fonction RPC cleanup_test_data()..."
echo ""

# Vérifier si le fichier SQL existe
if [ ! -f "$SQL_FILE" ]; then
    echo "❌ Erreur: Fichier SQL introuvable: $SQL_FILE"
    exit 1
fi

# Vérifier si Supabase CLI est installé
if ! command -v supabase &> /dev/null; then
    echo "❌ Erreur: Supabase CLI n'est pas installé"
    echo ""
    echo "📦 Installation:"
    echo "  npm install -g supabase"
    echo "  ou"
    echo "  brew install supabase/tap/supabase"
    echo ""
    echo "📝 INSTRUCTIONS MANUELLES (Alternative):"
    echo "1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new"
    echo "2. Ouvrez le fichier: $SQL_FILE"
    echo "3. Copiez tout le contenu"
    echo "4. Collez dans l'éditeur SQL du dashboard"
    echo "5. Cliquez sur 'Run' pour exécuter"
    exit 1
fi

# Vérifier si on est dans un projet Supabase
if [ ! -f "supabase/config.toml" ]; then
    echo "⚠️  Avertissement: Fichier supabase/config.toml introuvable"
    echo "   Le script va tenter d'exécuter le SQL directement"
    echo ""
fi

echo "🔄 Exécution du script SQL..."
echo ""

# Essayer d'exécuter via Supabase CLI
if supabase db execute -f "$SQL_FILE" 2>/dev/null; then
    echo "✅ Fonction RPC installée avec succès!"
    echo "   Vous pouvez maintenant utiliser 'Réparation Magique' dans l'application"
    exit 0
else
    echo "⚠️  Exécution via CLI échouée (normal si vous n'êtes pas connecté)"
    echo ""
    echo "📝 INSTRUCTIONS MANUELLES:"
    echo "1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new"
    echo "2. Ouvrez le fichier: $SQL_FILE"
    echo "3. Copiez tout le contenu"
    echo "4. Collez dans l'éditeur SQL du dashboard"
    echo "5. Cliquez sur 'Run' pour exécuter"
    echo ""
    echo "✅ Une fois installée, la fonction sera automatiquement utilisée par 'Réparation Magique'"
    exit 1
fi
