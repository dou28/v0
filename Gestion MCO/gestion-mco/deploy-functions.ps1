# Script de Deploiement des Edge Functions Supabase
# Ce script deploye les fonctions vehicle-history-sheet et vehicle-folder-upload

param(
    [string]$Token = "sbp_f0cca18ec8f57ca57cca04287841ce753f42b6f9"
)

Write-Host "Deploiement des Edge Functions Supabase..." -ForegroundColor Cyan

# Definir le token d'acces
$env:SUPABASE_ACCESS_TOKEN = $Token

# Verifier que nous sommes dans le bon repertoire
if (-not (Test-Path "supabase/functions")) {
    Write-Host "Erreur: Ce script doit etre execute depuis le repertoire 'Gestion MCO/gestion-mco'" -ForegroundColor Red
    exit 1
}

# Deployer vehicle-history-sheet
Write-Host ""
Write-Host "Deploiement de vehicle-history-sheet..." -ForegroundColor Yellow
supabase functions deploy vehicle-history-sheet
if ($LASTEXITCODE -ne 0) {
    Write-Host "Echec du deploiement de vehicle-history-sheet" -ForegroundColor Red
    exit 1
}

# Deployer vehicle-folder-upload
Write-Host ""
Write-Host "Deploiement de vehicle-folder-upload..." -ForegroundColor Yellow
supabase functions deploy vehicle-folder-upload
if ($LASTEXITCODE -ne 0) {
    Write-Host "Echec du deploiement de vehicle-folder-upload" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Toutes les fonctions ont ete deployees avec succes!" -ForegroundColor Green
$dashboardUrl = "https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions"
Write-Host "Dashboard: $dashboardUrl" -ForegroundColor Cyan
