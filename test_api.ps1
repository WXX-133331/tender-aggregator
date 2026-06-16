try {
  $r = Invoke-WebRequest -Uri 'http://127.0.0.1:4000/api/tenders?pageSize=5' -UseBasicParsing
  Write-Output "API OK"
  Write-Output $r.Content.Substring(0, [Math]::Min(1500, $r.Content.Length))
} catch {
  Write-Output "API ERROR: $($_.Exception.Message)"
  if ($_.Exception.Response) {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    Write-Output "BODY: $($reader.ReadToEnd())"
  }
}
