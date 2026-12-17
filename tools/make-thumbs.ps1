<#
	Creates small thumbnail copies of every project photo.

	  images/Work/2026.11.09/2026.11.09_1.jpg  ->  images/Work/2026.11.09/thumbs/2026.11.09_1.jpg

	The site loads these thumbnails for the gallery grid and the photo strip, and only
	loads the full-size photo when a project is opened. Existing thumbnails are skipped.

	Usage (from the site folder):
	  pwsh tools\make-thumbs.ps1            # create any missing thumbnails
	  pwsh tools\make-thumbs.ps1 -Force     # re-create all thumbnails
#>
param(
	[switch]$Force,
	[int]$ShortSide = 360,   # thumbnail's shorter side in pixels (gallery shows ~200px, so this is sharp on high-DPI screens)
	[int]$Quality = 72
)

Add-Type -AssemblyName System.Drawing

$root = Join-Path $PSScriptRoot '..\images\Work' | Resolve-Path
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)

$made = 0; $skipped = 0

Get-ChildItem $root -Recurse -File -Include *.jpg, *.jpeg |
	Where-Object { $_.Directory.Name -ne 'thumbs' } |
	ForEach-Object {

		$thumbDir = Join-Path $_.DirectoryName 'thumbs'
		$thumbPath = Join-Path $thumbDir $_.Name

		if (-not $Force -and (Test-Path $thumbPath)) { $skipped++; return }

		New-Item -ItemType Directory -Force -Path $thumbDir | Out-Null

		$src = [System.Drawing.Image]::FromFile($_.FullName)
		try {
			# Apply the camera's EXIF rotation so the thumbnail is upright.
			if ($src.PropertyIdList -contains 0x0112) {
				switch ($src.GetPropertyItem(0x0112).Value[0]) {
					3 { $src.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
					6 { $src.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
					8 { $src.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
				}
			}

			$scale = [Math]::Min(1.0, $ShortSide / [Math]::Min($src.Width, $src.Height))
			$w = [int][Math]::Max(1, [Math]::Round($src.Width * $scale))
			$h = [int][Math]::Max(1, [Math]::Round($src.Height * $scale))

			$bmp = New-Object System.Drawing.Bitmap($w, $h)
			try {
				$g = [System.Drawing.Graphics]::FromImage($bmp)
				$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
				$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
				$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
				$g.DrawImage($src, 0, 0, $w, $h)
				$g.Dispose()
				$bmp.Save($thumbPath, $jpegCodec, $encoderParams)
			}
			finally { $bmp.Dispose() }
		}
		finally { $src.Dispose() }

		$made++
	}

Write-Host "Thumbnails created: $made, skipped (already exist): $skipped"
