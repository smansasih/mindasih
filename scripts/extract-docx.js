const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const psFile = path.join(__dirname, 'extract.ps1');
const psCode = `
$src = 'D:\\PROJECT\\MINDASIH\\Pemetaan aspirasi warga satuan pendidikan.docx'
$temp = 'D:\\PROJECT\\MINDASIH\\mindasih\\scripts\\temp_doc.docx'

$fileStream = [System.IO.File]::Open($src, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
$outStream = [System.IO.File]::Create($temp)
$fileStream.CopyTo($outStream)
$fileStream.Close()
$outStream.Close()

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($temp)
$entry = $zip.GetEntry('word/document.xml')
$stream = $entry.Open()
$reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
$content = $reader.ReadToEnd()
$reader.Close()
$stream.Close()
$zip.Dispose()
[System.IO.File]::WriteAllText('D:\\PROJECT\\MINDASIH\\mindasih\\scripts\\doc.xml', $content, [System.Text.Encoding]::UTF8)
`;

fs.writeFileSync(psFile, psCode, 'utf8');
execSync(`powershell -ExecutionPolicy Bypass -File "${psFile}"`);

const xml = fs.readFileSync(path.join(__dirname, 'doc.xml'), 'utf8');

const textWithNewlines = xml
  .replace(/<w:tr[^>]*>/g, '\n[ROW] ')
  .replace(/<w:tc[^>]*>/g, ' [COL] ')
  .replace(/<w:p[^>]*>/g, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'");

console.log('=== EXTRACTED TEXT FROM DOCX ===');
console.log(textWithNewlines);
fs.writeFileSync(path.join(__dirname, 'extracted_lk.txt'), textWithNewlines, 'utf8');
