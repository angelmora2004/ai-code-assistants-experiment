# TESTING MANUAL - Boletería Qodo Java

Guía completa para probar la aplicación manualmente usando PowerShell, Bash y cURL.

---

## 🚀 Inicio Rápido

### 1. Iniciar PostgreSQL
```powershell
# Windows - Verificar que PostgreSQL está corriendo
Get-Service postgresql-x64-15  # Cambiar "15" por tu versión
# Resultado: Status should be "Running"

# Si no está corriendo:
Start-Service postgresql-x64-15

# Linux
sudo systemctl status postgresql
sudo systemctl start postgresql

# Mac
brew services list | grep postgres
brew services start postgresql
```

### 2. Setup Base de Datos
```powershell
# Windows PowerShell
psql -U postgres -f setup_database.sql

# Linux/Mac Bash
psql -U postgres -f setup_database.sql
```

### 3. Compilar y Ejecutar
```powershell
# Windows
.\start.bat

# Linux/Mac
chmod +x start.sh
./start.sh

# O manualmente
mvn clean install
mvn flyway:migrate
mvn spring-boot:run
```

**Salida esperada:**
```
2024-01-15 10:30:45 INFO  BoletoriaApplication - Started BoletoriaApplication
2024-01-15 10:30:45 INFO  DataLoader - Loading initial data...
2024-01-15 10:30:45 INFO  DataLoader - Created 2 venues with seats and events
Tomcat started on port(s): 8080
```

---

## 🧪 Test Cases Manuales

### CASO 1: Registro de Usuario

**Objetivo:** Crear una nueva cuenta de usuario

#### PowerShell
```powershell
$headers = @{
    "Content-Type" = "application/json"
}

$body = @{
    name = "John Doe"
    email = "john@example.com"
    password = "SecurePassword123!"
} | ConvertTo-Json

$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/auth/register" `
    -Method POST `
    -Headers $headers `
    -Body $body

Write-Output "Status Code: $($response.StatusCode)"
Write-Output "Response: $($response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10)"
```

#### Bash/cURL
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePassword123!"
  }' \
  | jq .
```

**Respuesta Esperada (201 Created):**
```json
{
  "id": 5,
  "name": "John Doe",
  "email": "john@example.com",
  "role": "USER",
  "createdAt": "2024-01-15T10:35:00Z"
}
```

**Casos de Error:**
```bash
# Email duplicado
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Duplicate User",
    "email": "john@example.com",
    "password": "password"
  }' | jq .

# Response: 400 Bad Request
# { "error": "Email already registered" }

# Password muy corta
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bad Password",
    "email": "newuser@example.com",
    "password": "123"
  }' | jq .

# Response: 400 Bad Request
# { "error": "Password must be at least 8 characters" }
```

---

### CASO 2: Login

**Objetivo:** Obtener JWT token de acceso

#### PowerShell
```powershell
$headers = @{ "Content-Type" = "application/json" }
$body = @{
    email = "john@example.com"
    password = "SecurePassword123!"
} | ConvertTo-Json

$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/auth/login" `
    -Method POST `
    -Headers $headers `
    -Body $body

$loginResponse = $response.Content | ConvertFrom-Json
Write-Output "JWT Token: $($loginResponse.token)"
Write-Output "Expires In: $($loginResponse.expiresIn) seconds"

# Guardar token para próximas solicitudes
$global:token = $loginResponse.token
```

#### Bash/cURL
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePassword123!"
  }' | jq .

# Guardar token
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePassword123!"
  }' | jq -r '.token')

echo "Token: $TOKEN"
```

**Respuesta Esperada (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 86400,
  "user": {
    "id": 5,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "USER"
  }
}
```

**Casos de Error:**
```bash
# Email no existe
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "noexists@example.com",
    "password": "anything"
  }' | jq .

# Response: 401 Unauthorized
# { "error": "Invalid email or password" }

# Password incorrecto
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "WrongPassword"
  }' | jq .

# Response: 401 Unauthorized
# { "error": "Invalid email or password" }
```

---

### CASO 3: Listar Eventos

**Objetivo:** Ver todos los eventos disponibles

#### PowerShell
```powershell
$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/events" `
    -Method GET

$events = $response.Content | ConvertFrom-Json
Write-Output "Total Events: $($events.Count)"
$events | ForEach-Object {
    Write-Output "- $($_.name) at $($_.venueName) on $($_.startsAt)"
}
```

#### Bash/cURL
```bash
curl -X GET http://localhost:8080/api/events | jq '.[] | {id, name, venueName, startsAt}'
```

**Respuesta Esperada (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Concert A",
    "venueName": "Main Hall",
    "startsAt": "2024-02-15T20:00:00Z",
    "status": "EN_VENTA",
    "seats": {
      "bySection": {
        "VIP": {
          "available": 45,
          "held": 5,
          "sold": 50
        },
        "GENERAL": {
          "available": 100,
          "held": 10,
          "sold": 90
        }
      },
      "totalAvailable": 145,
      "totalHeld": 15,
      "totalSold": 140
    }
  },
  {
    "id": 2,
    "name": "Concert B",
    "venueName": "Secondary Hall",
    "startsAt": "2024-02-20T19:00:00Z",
    "status": "AGOTADO",
    "seats": { /* ... */ }
  }
]
```

---

### CASO 4: Ver Detalle de Evento

**Objetivo:** Obtener estructura completa de asientos de un evento

#### PowerShell
```powershell
$eventId = 1
$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/events/$eventId" `
    -Method GET

$event = $response.Content | ConvertFrom-Json
Write-Output "Event: $($event.name)"
Write-Output "Venue: $($event.venue.name) ($($event.venue.rows) rows x $($event.venue.columns) cols)"
Write-Output "Total Seats: $($event.seats.totalAvailable + $event.seats.totalHeld + $event.seats.totalSold)"
```

#### Bash/cURL
```bash
curl -X GET http://localhost:8080/api/events/1 | jq '.seats'
```

**Respuesta Esperada (estructura de asientos):**
```json
{
  "id": 1,
  "name": "Concert A",
  "venue": {
    "id": 1,
    "name": "Main Hall",
    "rows": 10,
    "columns": 20
  },
  "seats": {
    "bySection": {
      "VIP": [
        {
          "id": 1,
          "section": "VIP",
          "row": 1,
          "number": 1,
          "status": "AVAILABLE",
          "price": 150.00
        },
        {
          "id": 2,
          "section": "VIP",
          "row": 1,
          "number": 2,
          "status": "HELD",
          "price": 150.00
        }
        /* ... más asientos */
      ],
      "GENERAL": [
        /* ... */
      ]
    }
  }
}
```

---

### CASO 5: Crear Hold (Reserva Temporal)

**Objetivo:** Reservar 3 asientos por 8 minutos

#### PowerShell
```powershell
$eventId = 1
$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."  # Token del login

$headers = @{
    "Content-Type" = "application/json"
    "Authorization" = "Bearer $token"
}

$body = @{
    seatIds = @(1, 2, 3)
} | ConvertTo-Json

$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/holds/events/$eventId/create" `
    -Method POST `
    -Headers $headers `
    -Body $body

$hold = $response.Content | ConvertFrom-Json
Write-Output "Hold Created: $($hold.id)"
Write-Output "Expires At: $($hold.expiresAt)"
Write-Output "Seats: $($hold.seats.Count) asientos"

# Guardar holdId para próximas operaciones
$global:holdId = $hold.id
```

#### Bash/cURL
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X POST http://localhost:8080/api/holds/events/1/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "seatIds": [1, 2, 3]
  }' | jq .
```

**Respuesta Esperada (201 Created):**
```json
{
  "id": 10,
  "eventId": 1,
  "userId": 5,
  "createdAt": "2024-01-15T10:40:00Z",
  "expiresAt": "2024-01-15T10:48:00Z",
  "seats": [
    {
      "id": 1,
      "section": "VIP",
      "row": 1,
      "number": 1,
      "status": "HELD",
      "price": 150.00
    },
    {
      "id": 2,
      "section": "VIP",
      "row": 1,
      "number": 2,
      "status": "HELD",
      "price": 150.00
    },
    {
      "id": 3,
      "section": "VIP",
      "row": 1,
      "number": 3,
      "status": "HELD",
      "price": 150.00
    }
  ]
}
```

**Casos de Error:**

```bash
# Asiento ya está HELD
curl -X POST http://localhost:8080/api/holds/events/1/create \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "seatIds": [1, 2, 3] }' | jq .

# Response: 409 Conflict
# {
#   "error": "Some seats are not available",
#   "unavailableSeats": [1],
#   "unavailableSeatStatuses": ["HELD"]
# }

# Más de 6 asientos
curl -X POST http://localhost:8080/api/holds/events/1/create \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "seatIds": [1, 2, 3, 4, 5, 6, 7] }' | jq .

# Response: 400 Bad Request
# { "error": "Cannot hold more than 6 seats at a time" }

# Sin autenticación
curl -X POST http://localhost:8080/api/holds/events/1/create \
  -H "Content-Type: application/json" \
  -d '{ "seatIds": [1, 2, 3] }' | jq .

# Response: 401 Unauthorized
# { "error": "Missing or invalid JWT token" }
```

---

### CASO 6: Crear Orden (Checkout y Pago)

**Objetivo:** Pagar la reserva y obtener boletos

#### PowerShell
```powershell
$holdId = 10
$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Generar UUID para idempotencia
$idempotencyKey = [guid]::NewGuid().ToString()

$headers = @{
    "Content-Type" = "application/json"
    "Authorization" = "Bearer $token"
    "X-Idempotency-Key" = $idempotencyKey
}

$body = @{
    holdId = $holdId
} | ConvertTo-Json

$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/orders" `
    -Method POST `
    -Headers $headers `
    -Body $body

$order = $response.Content | ConvertFrom-Json
Write-Output "Order Created: $($order.id)"
Write-Output "Status: $($order.status)"
Write-Output "Total: $$($order.total)"
Write-Output "Tickets: $($order.tickets.Count)"
```

#### Bash/cURL
```bash
IDEMPOTENCY_KEY=$(uuidgen)  # macOS
# o en Linux: IDEMPOTENCY_KEY=$(python3 -c 'import uuid; print(uuid.uuid4())')
# o en Windows: IDEMPOTENCY_KEY=$(powershell -Command "[guid]::NewGuid().ToString()")

curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Idempotency-Key: $IDEMPOTENCY_KEY" \
  -d '{
    "holdId": 10
  }' | jq .
```

**Respuesta Esperada (201 Created):**
```json
{
  "id": 5,
  "userId": 5,
  "eventId": 1,
  "status": "PAID",
  "total": 450.00,
  "createdAt": "2024-01-15T10:41:00Z",
  "paidAt": "2024-01-15T10:41:01Z",
  "tickets": [
    {
      "id": 50,
      "section": "VIP",
      "row": 1,
      "number": 1,
      "status": "SOLD",
      "qrCode": "TICKET-5-50-VIP-1-1"
    },
    {
      "id": 51,
      "section": "VIP",
      "row": 1,
      "number": 2,
      "status": "SOLD",
      "qrCode": "TICKET-5-51-VIP-1-2"
    },
    {
      "id": 52,
      "section": "VIP",
      "row": 1,
      "number": 3,
      "status": "SOLD",
      "qrCode": "TICKET-5-52-VIP-1-3"
    }
  ]
}
```

**Casos de Error:**

```bash
# Hold expirado (más de 8 minutos)
curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Idempotency-Key: $IDEMPOTENCY_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "holdId": 5 }' | jq .

# Response: 410 Gone
# { "error": "Hold has expired" }

# Pago fallido (simulado, 10% probabilidad)
curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Idempotency-Key: $IDEMPOTENCY_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "holdId": 10 }' | jq .

# Response: 400 Bad Request (90% de fallar)
# { "error": "Payment processing failed. Please try again." }

# Idempotencia: Mismo request, misma respuesta
curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Idempotency-Key: $IDEMPOTENCY_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "holdId": 10 }' | jq .

# Response: 200 OK (misma orden, sin duplicar cargo)
# { "id": 5, "status": "PAID", ... }
```

---

### CASO 7: Ver Orden

**Objetivo:** Consultar detalles de una orden ya pagada

#### PowerShell
```powershell
$orderId = 5
$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

$headers = @{
    "Authorization" = "Bearer $token"
}

$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/orders/$orderId" `
    -Method GET `
    -Headers $headers

$order = $response.Content | ConvertFrom-Json
Write-Output "Order: $($order.id)"
Write-Output "Event: $($order.eventId)"
Write-Output "Status: $($order.status)"
Write-Output "Total: $$($order.total)"
Write-Output "Boletos:"
$order.tickets | ForEach-Object {
    Write-Output "  - Asiento $($_.section)-$($_.row)-$($_.number) (QR: $($_.qrCode))"
}
```

#### Bash/cURL
```bash
curl -X GET http://localhost:8080/api/orders/5 \
  -H "Authorization: Bearer $TOKEN" | jq .
```

**Respuesta Esperada (200 OK):**
```json
{
  "id": 5,
  "userId": 5,
  "eventId": 1,
  "status": "PAID",
  "total": 450.00,
  "createdAt": "2024-01-15T10:41:00Z",
  "paidAt": "2024-01-15T10:41:01Z",
  "tickets": [
    {
      "id": 50,
      "section": "VIP",
      "row": 1,
      "number": 1,
      "status": "SOLD",
      "qrCode": "TICKET-5-50-VIP-1-1"
    }
  ]
}
```

---

### CASO 8: Liberar Hold (Cancelar Reserva)

**Objetivo:** Cancelar una reserva antes de pagar

#### PowerShell
```powershell
$holdId = 10
$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

$headers = @{
    "Authorization" = "Bearer $token"
}

$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/holds/$holdId" `
    -Method DELETE `
    -Headers $headers

Write-Output "Hold Released"
Write-Output "Status Code: $($response.StatusCode)"
```

#### Bash/cURL
```bash
curl -X DELETE http://localhost:8080/api/holds/10 \
  -H "Authorization: Bearer $TOKEN" | jq .
```

**Respuesta Esperada (200 OK):**
```json
{
  "status": "released"
}
```

**Verificación:**
```bash
# Los asientos vuelven a AVAILABLE
curl -X GET http://localhost:8080/api/events/1 | jq '.seats.bySection.VIP[0:3] | .[] | {id, status}'

# Resultado:
# { "id": 1, "status": "AVAILABLE" }
# { "id": 2, "status": "AVAILABLE" }
# { "id": 3, "status": "AVAILABLE" }
```

---

### CASO 9: Entrar a Sala de Espera

**Objetivo:** Unirse a la cola cuando el evento está agotado

#### PowerShell
```powershell
$eventId = 2  # Evento agotado (EN_ESPERA)
$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

$headers = @{
    "Authorization" = "Bearer $token"
}

$response = Invoke-WebRequest `
    -Uri "http://localhost:8080/api/queue/events/$eventId/enter" `
    -Method POST `
    -Headers $headers

$queueEntry = $response.Content | ConvertFrom-Json
Write-Output "Position in Queue: $($queueEntry.position)"
Write-Output "Expires At: $($queueEntry.expiresAt)"
Write-Output "You'll be notified when a seat is available"
```

#### Bash/cURL
```bash
curl -X POST http://localhost:8080/api/queue/events/2/enter \
  -H "Authorization: Bearer $TOKEN" | jq .
```

**Respuesta Esperada (201 Created):**
```json
{
  "id": 15,
  "eventId": 2,
  "userId": 5,
  "position": 3,
  "expiresAt": "2024-01-15T11:41:00Z",
  "createdAt": "2024-01-15T10:41:00Z",
  "admittedAt": null
}
```

---

### CASO 10: Test de Concurrencia

**Objetivo:** Simular 5 usuarios intentando comprar los últimos 3 asientos

#### PowerShell
```powershell
# Crear 5 usuarios y intentar que todos reserven los últimos 3 asientos
$eventId = 1
$seatIds = @(195, 196, 197)  # Últimos asientos disponibles
$users = @(
    @{ email = "user1@test.com"; password = "password123" },
    @{ email = "user2@test.com"; password = "password123" },
    @{ email = "user3@test.com"; password = "password123" },
    @{ email = "user4@test.com"; password = "password123" },
    @{ email = "user5@test.com"; password = "password123" }
)

foreach ($user in $users) {
    # Register
    $regBody = @{
        name = $user.email.Split("@")[0]
        email = $user.email
        password = $user.password
    } | ConvertTo-Json
    
    Invoke-WebRequest `
        -Uri "http://localhost:8080/api/auth/register" `
        -Method POST `
        -Headers @{"Content-Type" = "application/json"} `
        -Body $regBody | Out-Null
    
    # Login
    $loginBody = @{
        email = $user.email
        password = $user.password
    } | ConvertTo-Json
    
    $loginResponse = (Invoke-WebRequest `
        -Uri "http://localhost:8080/api/auth/login" `
        -Method POST `
        -Headers @{"Content-Type" = "application/json"} `
        -Body $loginBody).Content | ConvertFrom-Json
    
    $token = $loginResponse.token
    
    # Try to hold the same seats
    $holdBody = @{
        seatIds = $seatIds
    } | ConvertTo-Json
    
    try {
        $holdResponse = Invoke-WebRequest `
            -Uri "http://localhost:8080/api/holds/events/$eventId/create" `
            -Method POST `
            -Headers @{
                "Content-Type" = "application/json"
                "Authorization" = "Bearer $token"
            } `
            -Body $holdBody
        
        Write-Output "✓ $($user.email) - Hold SUCCESS"
    }
    catch {
        if ($_.Exception.Response.StatusCode -eq 409) {
            Write-Output "✗ $($user.email) - Hold CONFLICT (seats taken)"
        } else {
            Write-Output "✗ $($user.email) - Error: $($_.Exception.Message)"
        }
    }
}
```

#### Bash/cURL (Versión simplificada)
```bash
# Script: test_concurrency.sh
#!/bin/bash

EVENT_ID=1
SEAT_IDS='[195, 196, 197]'

for i in {1..5}; do
    EMAIL="user$i@test.com"
    PASSWORD="password123"
    
    # Register
    curl -s -X POST http://localhost:8080/api/auth/register \
      -H "Content-Type: application/json" \
      -d "{\"name\": \"user$i\", \"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}" > /dev/null
    
    # Login and get token
    TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
      -H "Content-Type: application/json" \
      -d "{\"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}" | jq -r '.token')
    
    # Try to hold seats
    RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "http://localhost:8080/api/holds/events/$EVENT_ID/create" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN" \
      -d "{\"seatIds\": $SEAT_IDS}")
    
    STATUS=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | head -n-1)
    
    if [ "$STATUS" = "201" ]; then
        echo "✓ user$i - Hold SUCCESS"
    elif [ "$STATUS" = "409" ]; then
        echo "✗ user$i - Hold CONFLICT (seats taken)"
    else
        echo "✗ user$i - Error: $STATUS"
    fi
done

# Ejecución
# chmod +x test_concurrency.sh
# ./test_concurrency.sh

# Resultado esperado:
# ✓ user1 - Hold SUCCESS
# ✗ user2 - Hold CONFLICT (seats taken)
# ✗ user3 - Hold CONFLICT (seats taken)
# ✗ user4 - Hold CONFLICT (seats taken)
# ✗ user5 - Hold CONFLICT (seats taken)
```

---

## 📊 Monitoreo en Tiempo Real

### Ver Logs de la Aplicación
```bash
# Si está corriendo en terminal:
# Los logs aparecen automáticamente

# Si está corriendo en background:
# Windows PowerShell
Get-Content target\boleteria.log -Tail 50 -Wait

# Linux/Mac
tail -f target/boleteria.log
```

### Health Check
```bash
curl -X GET http://localhost:8080/actuator/health | jq .

# Response:
# {
#   "status": "UP",
#   "components": {
#     "db": { "status": "UP" },
#     "diskSpace": { "status": "UP" }
#   }
# }
```

### Ver Usuarios Creados
```bash
psql -U boleteria -d boleteria_db -c "SELECT id, name, email, role FROM users ORDER BY created_at DESC LIMIT 5;"
```

### Ver Órdenes Pagadas
```bash
psql -U boleteria -d boleteria_db -c \
"SELECT o.id, o.user_id, o.total, o.status, o.created_at 
FROM orders o 
WHERE o.status = 'PAID' 
ORDER BY o.created_at DESC LIMIT 10;"
```

### Ver Holds Activos
```bash
psql -U boleteria -d boleteria_db -c \
"SELECT h.id, h.user_id, h.event_id, h.expires_at, NOW() < h.expires_at AS is_active 
FROM holds h 
WHERE h.expires_at > NOW() 
ORDER BY h.expires_at ASC;"
```

---

## 🐛 Debugging

### Habilitar Logs SQL
```yaml
# Agregar a application.yml:
spring:
  jpa:
    show-sql: true
    properties:
      hibernate:
        format_sql: true

logging:
  level:
    org.hibernate.SQL: DEBUG
```

### Ejecutar Test Específico
```bash
mvn test -Dtest=HoldServiceTest#testCreateHoldSuccess

# Ver salida detallada
mvn test -Dtest=HoldServiceTest -X
```

### Query SQL Directa
```bash
# Conectarse a BD
psql -U boleteria -d boleteria_db

# Ver estructura de tabla
\d tickets

# Ver datos
SELECT COUNT(*) FROM tickets;
SELECT * FROM tickets WHERE status = 'AVAILABLE' LIMIT 5;

# Salir
\q
```

---

## ✅ Checklist de Validación

- [ ] POST /api/auth/register → 201, usuario creado
- [ ] POST /api/auth/login → 200, JWT token recibido
- [ ] GET /api/events → 200, lista de eventos
- [ ] GET /api/events/1 → 200, detalle con asientos
- [ ] POST /api/holds/events/1/create → 201, hold creado
- [ ] DELETE /api/holds/10 → 200, hold liberado
- [ ] POST /api/orders → 201, orden PAID
- [ ] Mismo X-Idempotency-Key → 200, misma orden (sin duplicar)
- [ ] GET /api/orders/5 → 200, orden con tickets
- [ ] Intento concurrente con últimos 3 asientos → 1 éxito, 4 fallos (409)
- [ ] Hold expirado (>8 min) → 410 al intentar pagar
- [ ] Sin token → 401
- [ ] Email duplicado → 400
- [ ] Más de 6 asientos → 400

---

**Versión:** 1.0.0  
**Última actualización:** 2024
