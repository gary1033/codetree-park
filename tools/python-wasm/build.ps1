# Build in an isolated scratch directory. Nothing in docs/ is overwritten.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$work = Join-Path $root '.checks/python-sdk'
$source = Join-Path $work 'sources'
$output = Join-Path $work ('build-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $source,$output -Force | Out-Null
$upstream = @(
    @('https://www.python.org/ftp/python/3.13.18/Python-3.13.18.tar.xz', 'abb0102e6d4ae027509bcb82327d9dd85515b44a3ba8ad538cfc5e9847029f68'),
    @('https://www.sqlite.org/2026/sqlite-amalgamation-3550000.zip', 'c3408626159420e3096ff78825648787eb92e3e1250ecbae1ea096cfeb1fd782'),
    @('https://zlib.net/fossils/zlib-1.3.2.tar.gz', 'bb329a0a2cd0274d05519d61c667c062e06990d72e125ee2dfa8de64f0119d16')
)
foreach ($item in $upstream) {
    $path = Join-Path $source ($item[0].Split('/')[-1])
    if (-not (Test-Path -LiteralPath $path)) {
        Invoke-WebRequest -Uri $item[0] -OutFile $path
    }
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $item[1]) {
        throw "Source integrity mismatch for $path"
    }
}
$builder = 'emscripten/emsdk:3.1.74@sha256:af45409f3199d88db4b1b03af0098532c8fb33a375ac257463eeb0a622870d06'
Write-Output "Writing build logs and binaries to $output"
docker run --rm --network none --platform linux/amd64 `
    --mount "type=bind,source=$source,dst=/in,readonly" `
    --mount "type=bind,source=$PSScriptRoot,dst=/code,readonly" `
    --mount "type=bind,source=$output,dst=/out" `
    $builder python3 /code/compile.py
if ($LASTEXITCODE -ne 0) { throw "CPython build failed. Check logs in $output" }
python -X utf8 -B (Join-Path $PSScriptRoot 'package.py') $output $source
if ($LASTEXITCODE -ne 0) { throw 'CPython packaging failed.' }
