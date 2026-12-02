# Builds the Notepad++ plugin and its tests with MSVC, then runs the tests.
#   test_plugin          loads hue-md.dll with a mock Notepad++ and Scintilla,
#                        and checks the indicator fills on demo/demo.hue.md
#   test_spec_fixture    colors every spec example; test/spec-fixture.mjs
#                        compares the fills with spec/tokens.json
#   test_preview_render  renders the demo with the md-hue CLI and opens it in
#                        the embedded browser control the preview uses
# Needs Visual Studio with the C++ tools and Node.js. CI runs it on Windows.
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot  = Resolve-Path (Join-Path $scriptDir "..\..")
$outDir    = Join-Path $scriptDir "dist\test"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

& (Join-Path $scriptDir "build.ps1")
$dll = Join-Path $scriptDir "dist\hue-md\hue-md.dll"

$vswhere = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
$vsPath = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (-not $vsPath) { throw "Could not find Visual Studio with the C++ tools" }
$vcvars = Join-Path $vsPath "VC\Auxiliary\Build\vcvars64.bat"

function Build-Test([string]$name) {
  $src = Join-Path $scriptDir "test\$name.cpp"
  $exe = Join-Path $outDir "$name.exe"
  $cmd = "`"$vcvars`" && cl.exe /nologo /EHsc /std:c++17 /W3 `"$src`" /Fe:`"$exe`" /Fo:`"$outDir\$name.obj`""
  # Out-Host: the compiler output must not become part of the return value.
  cmd.exe /c $cmd | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "Compiling $name failed with exit code $LASTEXITCODE" }
  return $exe
}

$failed = 0

$exe = Build-Test "test_plugin"
& $exe $dll (Join-Path $repoRoot "demo\demo.hue.md")
if ($LASTEXITCODE -ne 0) { Write-Host "test_plugin FAILED"; $failed++ }

$fixtureScript = Join-Path $scriptDir "test\spec-fixture.mjs"
$examples = Join-Path $outDir "spec-examples.txt"
$fills = Join-Path $outDir "spec-fills.txt"
node $fixtureScript input $examples
if ($LASTEXITCODE -ne 0) { throw "Writing the spec examples failed" }
$exe = Build-Test "test_spec_fixture"
& $exe $dll $examples $fills
if ($LASTEXITCODE -ne 0) { Write-Host "test_spec_fixture FAILED"; $failed++ }
else {
  node $fixtureScript compare $fills
  if ($LASTEXITCODE -ne 0) { Write-Host "spec fixture FAILED"; $failed++ }
}

$env:HUE_MD_ROOT = $repoRoot
$exe = Build-Test "test_preview_render"
& $exe
if ($LASTEXITCODE -ne 0) { Write-Host "test_preview_render FAILED"; $failed++ }

if ($failed -gt 0) { throw "$failed Notepad++ test(s) failed" }
Write-Host "All Notepad++ tests passed"
