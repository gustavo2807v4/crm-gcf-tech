# npm run atualizar — depois de mudar o código: faz backup, recompila e reinicia o CRM.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
Set-Location $raiz

Write-Host '1/4 Backup antes de mexer...'
& npm.cmd run backup -- antes-de-atualizar
if ($LASTEXITCODE -ne 0) { throw 'O backup falhou: nada foi alterado.' }

Write-Host '2/4 Aplicando mudanças no banco (migrações), se houver...'
& npx.cmd prisma migrate deploy
& npx.cmd prisma generate

Write-Host '3/4 Parando o CRM...'
Stop-ScheduledTask -TaskName 'CRM GCF Tech' -ErrorAction SilentlyContinue
$pids = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($id in $pids) {
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$id").CommandLine
  if ($cmd -like "*$raiz*") { Stop-Process -Id $id -Force }
}
Start-Sleep -Seconds 2

Write-Host '4/4 Recompilando e subindo de novo...'
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'O build falhou: veja o erro acima. O CRM ficou parado.' }
Start-ScheduledTask -TaskName 'CRM GCF Tech'
Write-Host 'Pronto: http://localhost:3000'
