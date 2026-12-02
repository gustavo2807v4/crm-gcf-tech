# Backup do banco (npm run backup). Roda pela tarefa "CRM GCF Tech - backup"
# todo dia; se o PC estava desligado no horário, roda assim que ligar.
# Destino: BACKUP_DIR do .env (pasta do OneDrive). Saída em logs\backup.log.
$raiz = Split-Path $PSScriptRoot -Parent
Set-Location $raiz
$logs = Join-Path $raiz 'logs'
New-Item -ItemType Directory -Force $logs | Out-Null
$log = Join-Path $logs 'backup.log'
"$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  Backup automático" | Out-File $log -Append -Encoding utf8
& npm.cmd run backup -- diario 2>&1 | Out-File $log -Append -Encoding utf8
