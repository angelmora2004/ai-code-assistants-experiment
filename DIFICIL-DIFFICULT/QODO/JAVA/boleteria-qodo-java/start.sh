#!/bin/bash
# start.sh - Script para iniciar la aplicación

set -e

echo "============================================"
echo "Boletería Qodo - Sistema de Reservas"
echo "============================================"
echo ""

# Verificar que PostgreSQL está corriendo
echo "[1/5] Verificando PostgreSQL..."
if ! psql -U postgres -c "SELECT 1" > /dev/null 2>&1; then
    echo "❌ PostgreSQL no está corriendo"
    exit 1
fi
echo "✅ PostgreSQL verificado"

# Crear base de datos si no existe
echo "[2/5] Configurando base de datos..."
if ! psql -U postgres -lqt | cut -d \| -f 1 | grep -qw boleteria_db; then
    echo "Creando base de datos boleteria_db..."
    psql -U postgres -f setup_database.sql > /dev/null
    echo "✅ Base de datos creada"
else
    echo "✅ Base de datos ya existe"
fi

# Compilar proyecto
echo "[3/5] Compilando proyecto..."
if mvn clean package -q -DskipTests; then
    echo "✅ Compilación exitosa"
else
    echo "❌ Error en compilación"
    exit 1
fi

# Ejecutar tests
echo "[4/5] Ejecutando tests..."
if mvn test -q; then
    echo "✅ Tests pasados"
else
    echo "⚠️  Algunos tests fallaron (continuando)"
fi

# Iniciar aplicación
echo "[5/5] Iniciando aplicación..."
echo ""
echo "============================================"
echo "Boletería Qodo - Sistema Iniciado"
echo "============================================"
echo ""
echo "URLs disponibles:"
echo "  Frontend: http://localhost:8080/index.html"
echo "  API:      http://localhost:8080/api"
echo ""
echo "Usuarios de prueba:"
echo "  Admin:  admin@boleteria.com / password123"
echo "  User 1: john@example.com / password123"
echo "  User 2: jane@example.com / password123"
echo ""
echo "Presiona Ctrl+C para detener la aplicación"
echo ""

mvn spring-boot:run
