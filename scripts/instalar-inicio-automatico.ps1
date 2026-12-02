# Cria (ou remove) as tarefas do Windows que mantêm o CRM funcionando sozinho:
#   "CRM GCF Tech"          sobe o painel ao entrar no Windows (modo produção, sem janela)
#   "CRM GCF Tech - backup" backup diário às 12:30; se o PC estava desligado, roda ao ligar
# Também cria o atalho "CRM GCF Tech" na área de trabalho.
#
# Instalar:  powershell -ExecutionPolicy Bypass -File scripts\instalar-inicio-automatico.ps1
# Remover:   powershell -ExecutionPolicy Bypass -File scripts\instalar-inicio-automatico.ps1 -Remover
param([switch]$Remover)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$oculto = Join-Path $raiz 'scripts\oculto.vbs'
$atalho = Join-Path ([Environment]::GetFolderPath('Desktop')) 'CRM GCF Tech.url'

if ($Remover) {
  foreach ($nome in 'CRM GCF Tech', 'CRM GCF Tech - backup') {
    if (Get-ScheduledTask -TaskName $nome -ErrorAction SilentlyContinue) {
      Unregister-ScheduledTask -TaskName $nome -Confirm:$false
      "Tarefa removida: $nome"
    }
  }
  if (Test-Path $atalho) { Remove-Item $atalho; 'Atalho removido.' }
  return
}

function Acao($script) {
  New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$oculto`" `"$(Join-Path $raiz $script)`"" -WorkingDirectory $raiz
}

# Painel: ao entrar no Windows, com 30 s de folga para o sistema terminar de subir.
$aoEntrar = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$aoEntrar.Delay = 'PT30S'
$semLimite = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)
Register-ScheduledTask -TaskName 'CRM GCF Tech' -Action (Acao 'scripts\iniciar-crm.ps1') -Trigger $aoEntrar `
  -Settings $semLimite -Description 'Sobe o CRM GCF Tech em http://localhost:3000' -Force | Out-Null
'Tarefa criada: CRM GCF Tech (ao entrar no Windows)'

# Backup: todo dia 12:30; StartWhenAvailable = se perdeu o horário, roda quando der.
$diario = New-ScheduledTaskTrigger -Daily -At '12:30'
$recuperaAtraso = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'CRM GCF Tech - backup' -Action (Acao 'scripts\backup-diario.ps1') -Trigger $diario `
  -Settings $recuperaAtraso -Description 'Backup diário do banco do CRM GCF Tech' -Force | Out-Null
'Tarefa criada: CRM GCF Tech - backup (todo dia 12:30)'

# Atalho na área de trabalho.
"[InternetShortcut]`r`nURL=http://localhost:3000/`r`n" | Set-Content -Path $atalho -Encoding ASCII
"Atalho criado: $atalho"
