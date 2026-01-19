#!/bin/bash

# Quick Setup Script for Linux/Mac

echo "=== Sistema de Reservas - Setup ==="
echo ""

# Check if PostgreSQL is running
echo "Checking PostgreSQL..."
if command -v psql &> /dev/null; then
    echo "✓ PostgreSQL found: $(psql --version)"
else
    echo "✗ PostgreSQL not found or not in PATH"
    echo "Please install PostgreSQL"
    exit 1
fi

# Set environment variables
echo ""
echo "Setting environment variables..."
export DB_URL="jdbc:postgresql://localhost:5432/reservas"
export DB_USER="postgres"
echo -n "Enter PostgreSQL password: "
read -s DB_PASSWORD
export DB_PASSWORD
echo ""
export PORT="7000"

echo "✓ Environment variables set"

# Create database
echo ""
echo "Creating database..."
echo "CREATE DATABASE reservas;" | psql -U $DB_USER -d postgres 2>&1 > /dev/null
echo "✓ Database created (or already exists)"

# Run migrations
echo ""
echo "Running migrations..."
psql -U $DB_USER -d reservas -f migrations/001_initial_schema.sql
if [ $? -eq 0 ]; then
    echo "✓ Schema migration completed"
else
    echo "✗ Schema migration failed"
    exit 1
fi

psql -U $DB_USER -d reservas -f migrations/002_seed_data.sql
if [ $? -eq 0 ]; then
    echo "✓ Seed data loaded"
else
    echo "✗ Seed data loading failed"
    exit 1
fi

# Compile project
echo ""
echo "Compiling project..."
mvn clean compile
if [ $? -eq 0 ]; then
    echo "✓ Project compiled successfully"
else
    echo "✗ Compilation failed"
    exit 1
fi

echo ""
echo "=== Setup Complete! ==="
echo ""
echo "To run the application:"
echo "  mvn exec:java"
echo ""
echo "To run tests:"
echo "  mvn test"
echo ""
echo "Application will be available at: http://localhost:7000"
echo ""
echo "Default users:"
echo "  Admin: admin@example.com / password123"
echo "  User:  user@example.com / password123"
