# 프로젝트 내 텍스트 파일을 UTF-8(BOM 포함)로 변환 — 한국어 Windows 편집기 호환용.
# package.json / .gitignore 는 BOM이 도구 호환성을 해칠 수 있어 제외한다.
$root = Split-Path $PSScriptRoot -Parent
$exts = @("*.html", "*.css", "*.js", "*.md")
$utf8bom = New-Object System.Text.UTF8Encoding($true)
foreach ($ext in $exts) {
  Get-ChildItem -Path $root -Recurse -Filter $ext -File |
    Where-Object { $_.FullName -notmatch "\\node_modules\\" -and $_.FullName -notmatch "\\\.git\\" } |
    ForEach-Object {
      $t = [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8)
      [System.IO.File]::WriteAllText($_.FullName, $t, $utf8bom)
    }
}
Write-Host "UTF-8 BOM 변환 완료"
