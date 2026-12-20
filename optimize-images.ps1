# Fotoğrafları web için küçültür (uzun kenar 1600 px, JPEG kalite 82).
# Kullanım:
#   1) Orijinal fotoğrafları "photos-original" klasörüne koy.
#   2) Bu klasörde PowerShell aç ve çalıştır:
#        powershell -ExecutionPolicy Bypass -File .\optimize-images.ps1
#   3) Küçültülmüş hâlleri "images" klasörüne .jpg olarak yazılır.
# Not: Konum (GPS) gibi EXIF bilgileri yeni dosyaya yazılmaz; bu gizlilik için iyidir.

param(
  [string]$In = ".\photos-original",
  [string]$Out = ".\images",
  [int]$MaxEdge = 1600,
  [int]$Quality = 82
)

Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $In)) {
  New-Item -ItemType Directory -Path $In | Out-Null
  Write-Host "'$In' klasörü oluşturuldu. Fotoğrafları içine koyup scripti tekrar çalıştır."
  exit
}
New-Item -ItemType Directory -Force -Path $Out | Out-Null
$outFull = (Resolve-Path $Out).Path

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$params = New-Object System.Drawing.Imaging.EncoderParameters(1)
$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)

$files = Get-ChildItem -Path $In -File | Where-Object { $_.Extension -match '^\.(jpe?g|png|bmp|gif|tiff?)$' }
if (-not $files) { Write-Host "'$In' içinde fotoğraf yok."; exit }

foreach ($f in $files) {
  $img = $null; $bmp = $null
  try {
    $img = [System.Drawing.Image]::FromFile($f.FullName)

    # Telefon fotoğraflarının yan dönmesini düzelt (EXIF yönü)
    if ($img.PropertyIdList -contains 0x0112) {
      switch ([int]$img.GetPropertyItem(0x0112).Value[0]) {
        3 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
        6 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
        8 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
      }
    }

    $scale = [Math]::Min(1.0, $MaxEdge / [double][Math]::Max($img.Width, $img.Height))
    $w = [int][Math]::Round($img.Width * $scale)
    $h = [int][Math]::Round($img.Height * $scale)

    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::White)
    $g.DrawImage($img, 0, 0, $w, $h)
    $g.Dispose()

    $name = [IO.Path]::GetFileNameWithoutExtension($f.Name) + '.jpg'
    $target = Join-Path $outFull $name
    $bmp.Save($target, $codec, $params)
    $kb = [Math]::Round((Get-Item $target).Length / 1KB)
    Write-Host ("OK  {0}  ->  images\{1}  ({2}x{3}, {4} KB)" -f $f.Name, $name, $w, $h, $kb)
  }
  catch {
    Write-Host ("HATA  {0}: {1}" -f $f.Name, $_.Exception.Message)
  }
  finally {
    if ($bmp) { $bmp.Dispose() }
    if ($img) { $img.Dispose() }
  }
}
Write-Host "Bitti. Dosya adlarını content.js içindeki photos listesine yazmayı unutma."
