' Roda um script do PowerShell sem abrir janela (usado pelas tarefas do Windows).
' Uso: wscript.exe oculto.vbs "C:\caminho\script.ps1"
Set shell = CreateObject("WScript.Shell")
shell.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -File """ & WScript.Arguments(0) & """", 0, False
