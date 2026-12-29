# Asistente para cargar las variables de produccion de Brotivo en EAS (Expo), sin escribirlas en archivos ni en el
# chat (D-45). Pide cada dato en esta ventana, abre la pagina de donde sacarlo y lo carga con la CLI de EAS como
# variable del entorno "production" (y "preview" las que sirven para el APK de prueba). Todo es opcional: Enter
# vacio saltea el dato y se puede volver a correr cuando tengas mas cuentas creadas (pisa los valores anteriores).
# Deja en %TEMP%\brota-claves-eas.log solo el avance (sin datos).
# Uso: clic derecho > Ejecutar con PowerShell, o: powershell -ExecutionPolicy Bypass -File tools\cargar-claves-eas.ps1

$repo = 'chsolis159-369-a/Brota'
$raiz = Split-Path -Parent $PSScriptRoot
Set-Location $raiz
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
if (-not (Test-Path $gh)) { $gh = 'gh' }
$log = Join-Path $env:TEMP 'brota-claves-eas.log'
Set-Content -Path $log -Value 'inicio' -Encoding ascii

function Avance([string]$texto) { Add-Content -Path $log -Value $texto -Encoding ascii }

function Eas {
  # La CLI de EAS por npx.cmd, sin preguntar si se instala. No por npx (npx.ps1): arma el comando con el texto
  # literal de esta linea, donde @args no se expande, y la CLI recibe solo "--yes eas-cli@latest": muestra la ayuda
  # y termina con codigo 0. Asi el 2026-12-07 "init" y los "env:set" dieron OK sin hacer nada (D-57).
  & npx.cmd --yes eas-cli@latest @args
}

# Por si un comando sale bien sin hacer nada: lo que importa se comprueba despues (sesion, proyecto y variables).
function Sesion {
  $quien = (Eas whoami 2>$null | Out-String).Trim()
  if ($LASTEXITCODE -ne 0 -or $quien -eq '' -or $quien -match 'Not logged in|EAS command line tool') { return '' }
  return ($quien -split "`r?`n")[0].Trim()
}

function Paso([string]$titulo, [string[]]$lineas, [string]$pagina) {
  Write-Host ''
  Write-Host $titulo -ForegroundColor Cyan
  foreach ($l in $lineas) { Write-Host "  $l" }
  if ($pagina) { Start-Process $pagina }
}

function Mal([string]$texto) { Write-Host "  No parece correcto: $texto Proba de nuevo (o Enter vacio para saltear)." -ForegroundColor Yellow }

# Pide un dato hasta que cumpla el patron. Devuelve '' si se saltea.
function Pedir([string]$patron, [string]$ayuda) {
  while ($true) {
    $v = (Read-Host 'Pega aca (Enter vacio = saltear)').Trim()
    if ($v -eq '') { return '' }
    if ($v -match $patron) { return $v }
    Mal $ayuda
  }
}

$errores = 0
$cargadas = 0
$cargadasNombres = @()
# Carga una variable en EAS. Sensible: se usa en los builds y no se muestra en los registros de EAS. Salteada (Enter
# vacio), no toca la que ya este cargada. Al final se comprueba en EAS que cada una figure.
function Cargar([string]$nombre, [string]$valor, [string[]]$entornos) {
  if ($valor -eq '') { Write-Host "  (salteado: $nombre; si ya estaba cargada, queda como estaba)"; Avance "salteado $nombre"; return }
  $argumentos = @('env:set', '--name', $nombre, '--value', $valor, '--visibility', 'sensitive', '--scope', 'project', '--non-interactive')
  foreach ($e in $entornos) { $argumentos += @('--environment', $e) }
  Eas @argumentos *> $null
  if ($LASTEXITCODE -eq 0) {
    $script:cargadas++
    $script:cargadasNombres += [pscustomobject]@{ Nombre = $nombre; Entornos = $entornos }
    Write-Host "  Enviada: $nombre ($($entornos -join ', '))" -ForegroundColor Green
    Avance "ok $nombre"
  } else {
    $script:errores++
    Write-Host "  Fallo al cargar $nombre" -ForegroundColor Red
    Avance "fallo $nombre"
  }
}

Write-Host ''
Write-Host '=== Brotivo: cargar las variables de produccion en EAS ===' -ForegroundColor Green
Write-Host 'Cada dato es opcional: si todavia no creaste esa cuenta, Enter vacio y segui.'
Write-Host 'Para pegar en esta ventana: clic derecho. Despues, Enter.'

# 0. Sesion de Expo y proyecto vinculado.
Write-Host ''
Write-Host 'Revisando tu sesion de Expo...' -ForegroundColor Cyan
$usuario = Sesion
if ($usuario -eq '') {
  Write-Host '  Inicia sesion con tu usuario de Expo (expo.dev):'
  Eas login
  $usuario = Sesion
  if ($usuario -eq '') { Write-Host 'No se pudo iniciar sesion. Cerra la ventana y proba de nuevo.' -ForegroundColor Red; Avance 'fallo login'; Read-Host 'Presiona Enter para cerrar'; exit 1 }
}
Write-Host "  Sesion de Expo: $usuario" -ForegroundColor Green
Avance 'login ok'
function ProyectoVinculado {
  $config = Get-Content (Join-Path $raiz 'app.json') -Raw | ConvertFrom-Json
  return [bool]($config.expo.extra -and $config.expo.extra.eas -and $config.expo.extra.eas.projectId)
}
if (-not (ProyectoVinculado)) {
  Write-Host ''
  Write-Host 'El proyecto todavia no esta vinculado a EAS. Se va a crear en expo.dev (responde que si).' -ForegroundColor Cyan
  Eas init
  # Se mira app.json, no el codigo de salida (D-57).
  if (-not (ProyectoVinculado)) { Write-Host 'No se pudo vincular el proyecto (app.json sigue sin el ID). Avisale a Claude.' -ForegroundColor Red; Avance 'fallo init'; Read-Host 'Presiona Enter para cerrar'; exit 1 }
  Write-Host '  Se agrego el ID del proyecto en app.json: avisale a Claude para que lo suba al repositorio.' -ForegroundColor Yellow
  Avance 'init ok'
}

# 1. Supabase: se toman de las variables de GitHub (las cargo tools\cargar-claves.ps1); si no estan, se piden.
Paso 'PASO 1 de 5: Supabase (servidor del Agente y de los examenes)' @('Busco la URL y la clave publica en las variables de GitHub...') $null
$url = ''
$anon = ''
try { $url = (& $gh variable get EXPO_PUBLIC_SUPABASE_URL --repo $repo 2>$null | Out-String).Trim() } catch { $url = '' }
try { $anon = (& $gh variable get EXPO_PUBLIC_SUPABASE_ANON_KEY --repo $repo 2>$null | Out-String).Trim() } catch { $anon = '' }
if ($url -notmatch '^https://[a-z0-9]{15,30}\.supabase\.co$') {
  Write-Host '  No estan en GitHub. Copia la URL del proyecto (https://<codigo>.supabase.co) de Supabase > Project Settings > API.'
  Start-Process 'https://supabase.com/dashboard/projects'
  $url = Pedir '^https://[a-z0-9]{15,30}\.supabase\.co$' 'tiene que ser https://<codigo>.supabase.co.'
} else { Write-Host '  URL tomada de GitHub.' -ForegroundColor Green }
if ($anon -notmatch '^(sb_publishable_|eyJ)') {
  Write-Host '  Ahora la clave publica ("Publishable key", empieza con sb_publishable_, o la "anon" que empieza con eyJ).'
  $anon = Pedir '^(sb_publishable_|eyJ)' 'empieza con sb_publishable_ o con eyJ.'
} else { Write-Host '  Clave publica tomada de GitHub.' -ForegroundColor Green }
Avance 'paso 1 ok'

# 2. RevenueCat (cobro de la suscripcion).
Paso 'PASO 2 de 5: la clave publica de RevenueCat para Android' @(
  'Se abrio RevenueCat: Project settings > API keys > la clave publica de la app de Google Play.',
  'Empieza con goog_ (no la test_ del Test Store). Es publica: va dentro de la app.',
  'La secreta (sk_, version V1) va aparte: gh secret set REVENUECAT_SECRET_KEY --repo chsolis159-369-a/Brota',
  '(ver docs\play\monetizacion.md).'
) 'https://app.revenuecat.com/'
$revenuecat = Pedir '^goog_[A-Za-z0-9]+$' 'empieza con goog_.'
Avance 'paso 2 ok'

# 3. AdMob: ID de la app.
Paso 'PASO 3 de 5: el ID de la app en AdMob' @(
  'Se abrio AdMob: Apps > BROTA > App settings > App ID.',
  'Tiene la forma ca-app-pub-0000000000000000~0000000000 (con ~).'
) 'https://admob.google.com/'
$admobApp = Pedir '^ca-app-pub-\d{16}~\d{10}$' 'tiene la forma ca-app-pub-0000000000000000~0000000000.'
Avance 'paso 3 ok'

# 4. AdMob: bloques de anuncios.
Paso 'PASO 4 de 5: los bloques de anuncios de AdMob' @(
  'En AdMob: Apps > BROTA > Ad units. Cada uno tiene la forma ca-app-pub-0000000000000000/0000000000 (con /).',
  'Son cuatro: con recompensa para sumar preguntas, con recompensa para analizar fotos,',
  'intersticial para el final de los tests de modulo y nativo para Hoy y Aprender.'
) $null
$patronBloque = '^ca-app-pub-\d{16}/\d{10}$'
$ayudaBloque = 'tiene la forma ca-app-pub-0000000000000000/0000000000.'
Write-Host '  a) Con recompensa, para sumar preguntas al guia:'
$bloquePreguntas = Pedir $patronBloque $ayudaBloque
Write-Host '  b) Con recompensa, para analizar fotos:'
$bloqueFoto = Pedir $patronBloque $ayudaBloque
Write-Host '  c) Intersticial, al terminar un test de modulo:'
$bloqueIntersticial = Pedir $patronBloque $ayudaBloque
Write-Host '  d) Nativo, para Hoy, Aprender, las lecciones y el glosario:'
$bloqueNativo = Pedir $patronBloque $ayudaBloque
Avance 'paso 4 ok'

# 5. Telefonos de prueba (para probar el build de produccion sin generar trafico invalido).
Paso 'PASO 5 de 5: tus telefonos de prueba de anuncios' @(
  'Abri Brotivo (build de produccion) en tu telefono y busca en el registro de Android la linea',
  '"Use RequestConfiguration.Builder().setTestDeviceIds(...)": ahi esta el ID del dispositivo.',
  'Tambien sirve agregarlo en AdMob > Settings > Test devices. Si son varios, separalos con comas.'
) $null
$dispositivos = Pedir '^[A-Za-z0-9\-]+(\s*,\s*[A-Za-z0-9\-]+)*$' 'son IDs de letras y numeros, separados por comas.'
Avance 'paso 5 ok'

Write-Host ''
Write-Host 'Cargando en EAS...' -ForegroundColor Green
# Supabase y RevenueCat tambien en "preview" (APK de prueba, con anuncios de prueba).
Cargar 'EXPO_PUBLIC_SUPABASE_URL' $url @('production', 'preview')
Cargar 'EXPO_PUBLIC_SUPABASE_ANON_KEY' $anon @('production', 'preview')
Cargar 'EXPO_PUBLIC_REVENUECAT_ANDROID_KEY' $revenuecat @('production', 'preview')
# AdMob solo en "production": el APK de prueba sigue con los anuncios de prueba de Google.
Cargar 'ADMOB_ANDROID_APP_ID' $admobApp @('production')
Cargar 'EXPO_PUBLIC_ADMOB_REWARDED_ANDROID' $bloquePreguntas @('production')
Cargar 'EXPO_PUBLIC_ADMOB_REWARDED_FOTO_ANDROID' $bloqueFoto @('production')
Cargar 'EXPO_PUBLIC_ADMOB_INTERSTICIAL_ANDROID' $bloqueIntersticial @('production')
Cargar 'EXPO_PUBLIC_ADMOB_NATIVO_ANDROID' $bloqueNativo @('production')
Cargar 'EXPO_PUBLIC_ADMOB_DISPOSITIVOS_PRUEBA' $dispositivos @('production')
$url = $null; $anon = $null; $revenuecat = $null

# Comprobacion: cada variable cargada tiene que figurar en EAS (los nombres; los valores no se muestran).
if ($script:cargadasNombres.Count -gt 0) {
  Write-Host ''
  Write-Host 'Comprobando en EAS...' -ForegroundColor Cyan
  foreach ($entorno in @('production', 'preview')) {
    $lista = (Eas env:list --environment $entorno 2>$null | Out-String)
    foreach ($par in $script:cargadasNombres) {
      if ($par.Entornos -notcontains $entorno) { continue }
      if ($lista -match "(?m)^$($par.Nombre)=") { Write-Host "  En EAS ($entorno): $($par.Nombre)" -ForegroundColor Green }
      else { $script:errores++; Write-Host "  NO esta en EAS ($entorno): $($par.Nombre)" -ForegroundColor Red; Avance "falta $($par.Nombre) en $entorno" }
    }
  }
}

Write-Host ''
if ($errores -gt 0) {
  Write-Host "Algo fallo ($errores). No cierres esta ventana y avisale a Claude." -ForegroundColor Red
  Avance 'fin con errores'
  Read-Host 'Presiona Enter para cerrar'
  exit 1
}
Write-Host "LISTO: $cargadas variables cargadas en EAS. Ya podes cerrar esta ventana." -ForegroundColor Green
Write-Host 'Para verlas: npx.cmd eas-cli@latest env:list --environment production'
Avance 'fin'
Read-Host 'Presiona Enter para cerrar'
