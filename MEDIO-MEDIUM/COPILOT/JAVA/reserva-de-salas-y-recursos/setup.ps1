# Quick Setup Script for Windows PowerShell

Write-Host "=== Sistema de Reservas - Setup ===" -ForegroundColor Cyan
Write-Host ""

# Check if PostgreSQL is running
Write-Host "Checking PostgreSQL..." -ForegroundColor Yellow
try {
    $pgStatus = & psql --version 2>&1
    Write-Host "✓ PostgreSQL found: $pgStatus" -ForegroundColor Green
} catch {
    Write-Host "✗ PostgreSQL not found or not in PATH" -ForegroundColor Red
    Write-Host "Please install PostgreSQL and add it to PATH" -ForegroundColor Red
    exit 1
}

# Set environment variables
Write-Host ""
Write-Host "Setting environment variables..." -ForegroundColor Yellow
$env:DB_URL = "jdbc:postgresql://localhost:5432/reservas"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = Read-Host "Enter PostgreSQL password" -AsSecureString
$env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($env:DB_PASSWORD))
$env:PORT = "7000"

Write-Host "✓ Environment variables set" -ForegroundColor Green

# Create database
Write-Host ""
Write-Host "Creating database..." -ForegroundColor Yellow
$createDbCmd = "CREATE DATABASE reservas;"
echo $createDbCmd | & psql -U $env:DB_USER -d postgres 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Database created (or already exists)" -ForegroundColor Green
}

# Run migrations
Write-Host ""
Write-Host "Running migrations..." -ForegroundColor Yellow
Get-Content migrations\001_initial_schema.sql | & psql -U $env:DB_USER -d reservas
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Schema migration completed" -ForegroundColor Green
} else {
    Write-Host "✗ Schema migration failed" -ForegroundColor Red
    exit 1
}

Get-Content migrations\002_seed_data.sql | & psql -U $env:DB_USER -d reservas
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Seed data loaded" -ForegroundColor Green
} else {
    Write-Host "✗ Seed data loading failed" -ForegroundColor Red
    exit 1
}

# Compile project
Write-Host ""
Write-Host "Compiling project..." -ForegroundColor Yellow
mvn clean compile
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Project compiled successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Compilation failed" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=== Setup Complete! ===" -ForegroundColor Green
Write-Host ""
Write-Host "To run the application:" -ForegroundColor Cyan
Write-Host "  mvn exec:java" -ForegroundColor White
Write-Host ""
Write-Host "To run tests:" -ForegroundColor Cyan
Write-Host "  mvn test" -ForegroundColor White
Write-Host ""
Write-Host "Application will be available at: http://localhost:7000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Default users:" -ForegroundColor Yellow
Write-Host "  Admin: admin@example.com / password123" -ForegroundColor White
Write-Host "  User:  user@example.com / password123" -ForegroundColor White
