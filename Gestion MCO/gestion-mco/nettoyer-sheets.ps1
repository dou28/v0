# Script de Nettoyage des Google Sheets
# Utilise la fonction Edge cleanup-google-sheets pour nettoyer les Sheets

param(
    [switch]$AutoDelete = $false
)

$projectId = "pqfatdcrzmvqlolnmxkb"
$anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg"

$baseUrl = "https://$projectId.supabase.co/functions/v1/cleanup-google-sheets"
$headers = @{
    "Authorization" = "Bearer $anonKey"
    "Content-Type" = "application/json"
}

Write-Host "Script de Nettoyage des Google Sheets" -ForegroundColor Cyan
Write-Host ""

# 0. Diagnostic automatique
Write-Host "Diagnostic automatique..." -ForegroundColor Yellow
try {
    $diagnosticResponse = Invoke-RestMethod -Uri "$baseUrl/diagnostic" -Headers $headers -Method GET -ErrorAction Stop
    
    if ($diagnosticResponse.success) {
        $diag = $diagnosticResponse.diagnostic
        Write-Host "   Credentials: $($diag.checks.credentials.status)" -ForegroundColor $(if ($diag.checks.credentials.status -eq "ok") { "Green" } else { "Red" })
        
        if ($diag.checks.accessToken) {
            Write-Host "   Access Token: $($diag.checks.accessToken.status)" -ForegroundColor $(if ($diag.checks.accessToken.status -eq "ok") { "Green" } else { "Red" })
        }
        
        if ($diag.checks.folderAccess) {
            $folderStatus = if ($diag.checks.folderAccess.accessible) { "ok" } else { "error" }
            Write-Host "   Folder Access: $folderStatus" -ForegroundColor $(if ($folderStatus -eq "ok") { "Green" } else { "Red" })
            if ($diag.checks.folderAccess.folderName) {
                Write-Host "      Dossier: $($diag.checks.folderAccess.folderName)" -ForegroundColor Gray
            }
        }
        
        if ($diag.checks.sheetsInFolder) {
            Write-Host "   Sheets dans le dossier: $($diag.checks.sheetsInFolder.count)" -ForegroundColor White
        }
        
        if ($diag.checks.broadSearch) {
            Write-Host "   Sheets 'Historique_' (tous dossiers): $($diag.checks.broadSearch.found)" -ForegroundColor White
            if ($diag.checks.broadSearch.found -gt 0 -and $diag.checks.sheetsInFolder.count -eq 0) {
                Write-Host "   ⚠️  Attention: Des Sheets existent mais ne sont pas dans le dossier attendu!" -ForegroundColor Yellow
            }
        }
        
        if ($diag.checks.quota -and $diag.checks.quota.quota) {
            $usage = [int]$diag.checks.quota.quota.usage
            $limit = [int]$diag.checks.quota.quota.limit
            if ($limit -gt 0) {
                $usageGB = [math]::Round($usage / 1GB, 2)
                $limitGB = [math]::Round($limit / 1GB, 2)
                $percent = [math]::Round(($usage / $limit) * 100, 1)
                $color = if ($percent -gt 90) { "Red" } elseif ($percent -gt 75) { "Yellow" } else { "Green" }
                Write-Host "   Quota: $usageGB Go / $limitGB Go ($percent%)" -ForegroundColor $color
            }
        }
        
        if ($diag.summary -and $diag.summary.recommendations -and $diag.summary.recommendations.Count -gt 0) {
            Write-Host ""
            Write-Host "   Recommendations:" -ForegroundColor Yellow
            foreach ($rec in $diag.summary.recommendations) {
                $priorityColor = if ($rec.priority -eq "high") { "Red" } else { "Yellow" }
                Write-Host "   [$($rec.priority)] $($rec.issue)" -ForegroundColor $priorityColor
                Write-Host "      → $($rec.solution)" -ForegroundColor Gray
            }
        }
    } else {
        Write-Host "   Erreur: $($diagnosticResponse.error)" -ForegroundColor Red
        if ($diagnosticResponse.diagnostic) {
            Write-Host "   Diagnostic partiel disponible" -ForegroundColor Yellow
        }
    }
} catch {
    $errorMsg = $_.Exception.Message
    Write-Host "   Erreur lors du diagnostic: $errorMsg" -ForegroundColor Red
    
    # Essayer de lire la réponse d'erreur si disponible
    if ($_.Exception.Response) {
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "   Details: $responseBody" -ForegroundColor Gray
        } catch {
            # Ignore si on ne peut pas lire
        }
    }
}

Write-Host ""

# 1. Vérifier le quota
Write-Host "Verification du quota..." -ForegroundColor Yellow
try {
    $quotaResponse = Invoke-RestMethod -Uri "$baseUrl/quota" -Headers $headers -Method GET
    
    if ($quotaResponse.quota -and $quotaResponse.quota.usage -and $quotaResponse.quota.limit) {
        $usageBytes = [int]$quotaResponse.quota.usage
        $limitBytes = [int]$quotaResponse.quota.limit
        
        if ($limitBytes -gt 0) {
            $usageGB = [math]::Round($usageBytes / 1GB, 2)
            $limitGB = [math]::Round($limitBytes / 1GB, 2)
            $percentUsed = [math]::Round(($usageGB / $limitGB) * 100, 1)
            
            $percentText = "$percentUsed%"
            $color = if ($percentUsed -gt 90) { "Red" } elseif ($percentUsed -gt 75) { "Yellow" } else { "Green" }
            Write-Host "   Espace utilise: $usageGB Go / $limitGB Go ($percentText)" -ForegroundColor $color
        } else {
            Write-Host "   Quota limite non disponible" -ForegroundColor Yellow
            if ($usageBytes) {
                $usageGB = [math]::Round($usageBytes / 1GB, 2)
                Write-Host "   Espace utilise: $usageGB Go" -ForegroundColor White
            }
        }
    } else {
        Write-Host "   Informations de quota non disponibles" -ForegroundColor Yellow
        Write-Host "   Reponse: $($quotaResponse | ConvertTo-Json -Depth 2)" -ForegroundColor Gray
    }
} catch {
    Write-Host "   Erreur lors de la verification du quota: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "   Details: $responseBody" -ForegroundColor Gray
    }
}

Write-Host ""

# 2. Lister les Sheets
Write-Host "Liste des Sheets..." -ForegroundColor Yellow
try {
    $sheetsResponse = Invoke-RestMethod -Uri "$baseUrl/list" -Headers $headers -Method GET
    
    if (-not $sheetsResponse.success) {
        Write-Host "   Erreur: $($sheetsResponse.error)" -ForegroundColor Red
        if ($sheetsResponse.details) {
            Write-Host "   Details: $($sheetsResponse.details)" -ForegroundColor Gray
        }
    } else {
        Write-Host "   Total: $($sheetsResponse.total) Sheets" -ForegroundColor White
    
    if ($sheetsResponse.duplicates.Count -gt 0) {
        Write-Host "   Doublons detectes: $($sheetsResponse.duplicates.Count) groupes" -ForegroundColor Red
        
        $totalDuplicates = 0
        foreach ($dup in $sheetsResponse.duplicates) {
            $totalDuplicates += ($dup.count - 1) # -1 car on garde le plus recent
            Write-Host "      - $($dup.count) Sheets avec le meme nom (ID: $($dup.sheetIds[0]))" -ForegroundColor Yellow
        }
        
        Write-Host "   Sheets a supprimer: $totalDuplicates" -ForegroundColor Yellow
        
        # 3. Supprimer les doublons
        if ($AutoDelete) {
            $confirm = "O"
        } else {
            $confirm = Read-Host "`n   Supprimer les doublons ? (O/N)"
        }
        
        if ($confirm -eq "O" -or $confirm -eq "o") {
            Write-Host ""
            Write-Host "Suppression des doublons..." -ForegroundColor Cyan
            try {
                $deleteResponse = Invoke-RestMethod -Uri "$baseUrl/delete-duplicates" -Headers $headers -Method POST
                
                if ($deleteResponse.success) {
                    Write-Host "   $($deleteResponse.deleted) Sheets supprimes avec succes" -ForegroundColor Green
                    if ($deleteResponse.errors -gt 0) {
                        Write-Host "   $($deleteResponse.errors) erreurs lors de la suppression" -ForegroundColor Yellow
                    }
                } else {
                    Write-Host "   Erreur lors de la suppression" -ForegroundColor Red
                }
            } catch {
                Write-Host "   Erreur: $($_.Exception.Message)" -ForegroundColor Red
            }
        } else {
            Write-Host "   Suppression annulee" -ForegroundColor Yellow
        }
    } else {
        Write-Host "   Aucun doublon detecte" -ForegroundColor Green
    }
    }
} catch {
    Write-Host "   Erreur lors de la liste: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "   Details: $responseBody" -ForegroundColor Gray
        } catch {
            # Ignore si on ne peut pas lire la réponse
        }
    }
}

Write-Host ""
Write-Host "Script termine" -ForegroundColor Green
Write-Host ""
Write-Host "Pour supprimer automatiquement, utilisez: .\nettoyer-sheets.ps1 -AutoDelete" -ForegroundColor Cyan
