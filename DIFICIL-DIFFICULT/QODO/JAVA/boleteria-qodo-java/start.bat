@echo off
REM start.bat - Script para iniciar la aplicación en Windows

setlocal enabledelayedexpansion

cls
echo ============================================
echo Boleteria Qodo - Sistema de Reservas
echo ============================================
echo.

REM Compilar proyecto
echo [1/4] Compilando proyecto...
call mvn clean package -q -DskipTests
if %errorlevel% neq 0 (
    echo Error en compilacion
    exit /b 1
)
echo Compilacion exitosa
echo.

REM Ejecutar tests
echo [2/4] Ejecutando tests...
call mvn test -q
echo Tests completados
echo.

REM Limpiar pantalla
cls

REM Iniciar aplicación
echo [3/4] Iniciando aplicacion...
echo.
echo ============================================
echo Boleteria Qodo - Sistema Iniciado
echo ============================================
echo.
echo URLs disponibles:
echo   Frontend: http://localhost:8080/index.html
echo   API:      http://localhost:8080/api
echo.
echo Usuarios de prueba:
echo   Admin:  admin@boleteria.com / password123
echo   User 1: john@example.com / password123
echo   User 2: jane@example.com / password123
echo.
echo Presiona Ctrl+C para detener la aplicacion
echo.

call mvn spring-boot:run

pause
