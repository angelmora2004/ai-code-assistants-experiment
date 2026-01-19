# Script de inicialización de base de datos
# Ejecutar desde la raíz del proyecto

Write-Host "=== Inicialización de Base de Datos ===" -ForegroundColor Cyan
Write-Host ""

$DB_NAME = "reservas_java_copilot"
$DB_USER = "postgres"
$DB_PASSWORD = "angel"

# Configurar variable de entorno para password
$env:PGPASSWORD = $DB_PASSWORD

Write-Host "1. Verificando PostgreSQL..." -ForegroundColor Yellow
try {
    $pgVersion = & psql --version 2>&1
    Write-Host "   ✓ PostgreSQL encontrado: $pgVersion" -ForegroundColor Green
} catch {
    Write-Host "   ✗ PostgreSQL no encontrado" -ForegroundColor Red
    Write-Host "   Instala PostgreSQL y agrégalo al PATH" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "2. Creando base de datos '$DB_NAME'..." -ForegroundColor Yellow
$createDb = "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'"
$exists = & psql -U $DB_USER -d postgres -t -c $createDb 2>&1

if ($exists -match "1") {
    Write-Host "   ⚠ Base de datos ya existe" -ForegroundColor Yellow
} else {
    & psql -U $DB_USER -d postgres -c "CREATE DATABASE $DB_NAME;" 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✓ Base de datos creada" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Error al crear base de datos" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "3. Ejecutando migración de schema..." -ForegroundColor Yellow
Get-Content migrations\001_initial_schema.sql | & psql -U $DB_USER -d $DB_NAME 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ Schema creado exitosamente" -ForegroundColor Green
} else {
    Write-Host "   ✗ Error al crear schema" -ForegroundColor Red
    Write-Host "   Puede ser que las tablas ya existan" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "4. Cargando datos de prueba..." -ForegroundColor Yellow
Get-Content migrations\002_seed_data.sql | & psql -U $DB_USER -d $DB_NAME 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ Datos cargados exitosamente" -ForegroundColor Green
} else {
    Write-Host "   ✗ Error al cargar datos" -ForegroundColor Red
    Write-Host "   Puede ser que los datos ya existan" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "5. Verificando tablas..." -ForegroundColor Yellow
$tables = & psql -U $DB_USER -d $DB_NAME -c "\dt" 2>&1
Write-Host $tables

Write-Host ""
Write-Host "=== ✓ Inicialización Completa ===" -ForegroundColor Green
Write-Host ""
Write-Host "Ahora puedes ejecutar la aplicación:" -ForegroundColor Cyan
Write-Host "  mvn exec:java" -ForegroundColor White
Write-Host ""
Write-Host "Usuarios de prueba:" -ForegroundColor Yellow
Write-Host "  Admin: admin@example.com / password123" -ForegroundColor White
Write-Host "  User:  user@example.com / password123" -ForegroundColor White

# Limpiar variable de entorno
Remove-Item Env:\PGPASSWORD
