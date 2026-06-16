Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 1
Get-Process node -ErrorAction SilentlyContinue | Select-Object Id
