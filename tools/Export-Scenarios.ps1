[CmdletBinding()]
param([Parameter(Mandatory)][string]$KitDirectory)

$ErrorActionPreference = 'Stop'
$app = [Reflection.Assembly]::LoadFrom((Resolve-Path (Join-Path $KitDirectory 'SurfaceSalesKitFall2026.dll')).Path)
function Get-ContentRows([string]$type) {
    $app.GetType("SalesKit.Content.$type", $true).GetField('All', [Reflection.BindingFlags]'Static,NonPublic').GetValue($null)
}
$recap = @(Get-ContentRows 'Demos') | Where-Object { $_.Id.ToString() -eq 'Recap' }
if (-not $recap) { throw 'The source kit has no meeting recap.' }
$items = @([ordered]@{
    id='recap'; group='Everyday'; title=$recap.Title; description=$recap.OneLiner; inputLabel=$recap.InputLabel
    sample=$recap.Presets[0].Text; system=$recap.System; maxTokens=$recap.MaxTokens
    sections=@('Summary','Action items'); facts=@($recap.MustContain); footer=$null
})
foreach ($w in (Get-ContentRows 'Industries')) {
    $items += [ordered]@{
        id=$w.Id; group=$w.Industry; title=$w.Title; description=$w.OneLiner; inputLabel=$w.InputLabel
        sample=$w.Preset.Text; system=$w.System; maxTokens=$w.MaxTokens
        sections=@($w.Sections); facts=@($w.Facts); footer=$w.Footer
    }
}
if ($items.Count -ne 9) { throw "Expected a recap and eight workflows; found $($items.Count)." }
$json = ConvertTo-Json -InputObject $items -Depth 5
[IO.File]::WriteAllText((Join-Path (Split-Path $PSScriptRoot -Parent) 'docs\scenarios.json'), $json + "`n")
