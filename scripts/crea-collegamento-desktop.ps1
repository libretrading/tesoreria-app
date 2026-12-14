# Crea sul Desktop il collegamento "Tesoreria" che avvia l'app con un doppio clic.
$progetto = Split-Path -Parent $PSScriptRoot
$bat = Join-Path $progetto "avvia-tesoreria.bat"
$desktop = [Environment]::GetFolderPath("Desktop")
$percorso = Join-Path $desktop "Tesoreria.lnk"

$shell = New-Object -ComObject WScript.Shell
$link = $shell.CreateShortcut($percorso)
$link.TargetPath = $bat
$link.WorkingDirectory = $progetto
$link.WindowStyle = 7   # finestra ridotta a icona nella barra
$link.Description = "Avvia Tesoreria"
$link.IconLocation = "$env:SystemRoot\System32\SHELL32.dll,13"
$link.Save()
Write-Host "Collegamento creato: $percorso"
