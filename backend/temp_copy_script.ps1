$src = "C:\Users\swara\The-On-Looker"
$dst = "C:\Users\swara\Downloads\The On Lookers"
$exclude = @("node_modules", ".venv", ".git", ".next-build", "__pycache__", ".pytest_cache", ".next", "artifacts")
Get-ChildItem -Path $src -Exclude $exclude | ForEach-Object {
    if ($_.PSIsContainer) {
        Copy-Item -Path $_.FullName -Destination $dst -Recurse -Force -ErrorAction SilentlyContinue
    } else {
        Copy-Item -Path $_.FullName -Destination $dst -Force -ErrorAction SilentlyContinue
    }
}
Write-Host "Copy completed"
