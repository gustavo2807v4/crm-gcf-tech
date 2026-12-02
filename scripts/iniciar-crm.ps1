# Sobe o CRM em modo de produção (leve) em http://localhost:3000.
# Roda pela tarefa "CRM GCF Tech" ao entrar no Windows; também pode ser rodado à mão.
# Saída em logs\crm.log.
$ErrorActionPreference = 'Continue'
$raiz = Split-Path $PSScriptRoot -Parent
Set-Location $raiz

$logs = Join-Path $raiz 'logs'
New-Item -ItemType Directory -Force $logs | Out-Null
$log = Join-Path $logs 'crm.log'
# Log não cresce para sempre: passou de 5 MB, guarda o anterior e começa outro.
if ((Test-Path $log) -and (Get-Item $log).Length -gt 5MB) { Move-Item $log (Join-Path $logs 'crm.anterior.log') -Force }
# Tudo em UTF-8 (o redirecionamento padrão do PowerShell 5.1 grava UTF-16 e o log fica ilegível).
function Anotar($texto) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $texto" | Out-File $log -Append -Encoding utf8 }

if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) {
  Anotar 'Porta 3000 já estava em uso: o CRM (ou outro programa) já está rodando.'
  exit 0
}

# Sem build (primeira vez, ou depois de apagar a pasta .next): gera antes de subir.
if (-not (Test-Path (Join-Path $raiz '.next\BUILD_ID'))) {
  Anotar 'Build não encontrado: rodando npm run build...'
  & npm.cmd run build 2>&1 | Out-File $log -Append -Encoding utf8
}

Anotar 'Iniciando o CRM em http://localhost:3000'
# -H 127.0.0.1: só este PC acessa (sem isso, outras redes, como VPNs, também alcançariam o painel).
& npm.cmd start -- --port 3000 --hostname 127.0.0.1 2>&1 | Out-File $log -Append -Encoding utf8
Anotar "O CRM parou (código $LASTEXITCODE)."
