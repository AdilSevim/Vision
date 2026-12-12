# Upload Vision's database and AI functions to the cloud Supabase project.
# Once: npx supabase login   (browser).  Then, from the repo root in PowerShell:
#   $env:SUPABASE_DB_PASSWORD = '...'      # the project's database password (never commit it)
#   .\scripts\deploy-cloud.ps1 -ProjectRef XXXX   # XXXX = the part before .supabase.co
# Needs supabase\functions\.env with OPENAI_API_KEY (gitignored, already on this PC).
param([Parameter(Mandatory)][string]$ProjectRef)
$ErrorActionPreference = 'Continue'  # PS 5.1: native stderr is not failure; exit codes are checked
Set-Location (Join-Path $PSScriptRoot '..')
function Step($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed ($LASTEXITCODE)" } }
npx -y supabase@latest link --project-ref $ProjectRef -p $env:SUPABASE_DB_PASSWORD
Step 'link'
npx -y supabase@latest db push --include-seed -p $env:SUPABASE_DB_PASSWORD
Step 'db push'
npx -y supabase@latest secrets set --env-file supabase/functions/.env --project-ref $ProjectRef
Step 'secrets set'
npx -y supabase@latest functions deploy identify-product extract-offer transcribe --project-ref $ProjectRef
Step 'functions deploy'
Write-Host "OK. Supabase > Authentication > Sign In / Providers > Email: turn OFF 'Confirm email' for the demo."

