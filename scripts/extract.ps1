
$src = 'D:\PROJECT\MINDASIH\Pemetaan aspirasi warga satuan pendidikan.docx'
$temp = 'D:\PROJECT\MINDASIH\mindasih\scripts\temp_doc.docx'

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
[System.IO.File]::WriteAllText('D:\PROJECT\MINDASIH\mindasih\scripts\doc.xml', $content, [System.Text.Encoding]::UTF8)
