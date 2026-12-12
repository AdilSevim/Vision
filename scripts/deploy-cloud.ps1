# Upload Vision's database and AI functions to the cloud Supabase project.
# Once: npx supabase login   (browser).  Then, from the repo root in PowerShell:
#   $env:SUPABASE_DB_PASSWORD = '...'      # the project's database password (never commit it)
#   .\scripts\deploy-cloud.ps1 -ProjectRef XXXX   # XXXX = the part before .supabase.co
# Needs supabase\functions\.env with OPENAI_API_KEY (gitignored, already on this PC).
param([Parameter(Mandatory)][string]$ProjectRef)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
npx -y supabase@latest link --project-ref $ProjectRef -p $env:SUPABASE_DB_PASSWORD
npx -y supabase@latest db push --include-seed -p $env:SUPABASE_DB_PASSWORD
npx -y supabase@latest secrets set --env-file supabase/functions/.env --project-ref $ProjectRef
npx -y supabase@latest functions deploy identify-product extract-offer transcribe --project-ref $ProjectRef
Write-Host "OK. Supabase > Authentication > Sign In / Providers > Email: turn OFF 'Confirm email' for the demo."
