## Ejemplos de Uso del API

### 1. Registrarse

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Juan Pérez",
    "email": "juan@example.com",
    "password": "password123"
  }'
```

**Respuesta (201 Created):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "userId": 1,
  "email": "juan@example.com",
  "role": "USER"
}
```

### 2. Iniciar Sesión

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "juan@example.com",
    "password": "password123"
  }'
```

### 3. Obtener Perfil del Usuario

```bash
curl -X GET http://localhost:8080/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Listar Eventos

```bash
curl -X GET http://localhost:8080/api/events \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Respuesta (200 OK):**
```json
[
  {
    "eventId": 1,
    "name": "Concierto de Rock",
    "startAt": "2024-12-01T19:00:00Z",
    "status": "EN_VENTA",
    "highDemand": false,
    "venueId": 1,
    "totalSeats": 480,
    "availableSeats": 450,
    "heldSeats": 20,
    "soldSeats": 10
  }
]
```

### 5. Obtener Detalles del Evento

```bash
curl -X GET http://localhost:8080/api/events/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 6. Entrar a la Cola de Espera

```bash
curl -X POST http://localhost:8080/api/queue/events/2/enter \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Respuesta:**
```json
{
  "queueId": 1,
  "position": 15,
  "admitted": false,
  "admittedAt": null,
  "expiresAt": "2024-11-24T20:34:00Z"
}
```

### 7. Crear Reserva de Asientos (Hold)

```bash
curl -X POST http://localhost:8080/api/holds/events/1/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "seatIds": [1, 2, 3]
  }'
```

**Respuesta (201 Created):**
```json
{
  "holdId": 1,
  "expiresAt": "2024-11-24T18:34:00Z",
  "seats": [
    {
      "seatId": 1,
      "section": "A",
      "row": 1,
      "number": 1,
      "status": "HELD"
    },
    {
      "seatId": 2,
      "section": "A",
      "row": 1,
      "number": 2,
      "status": "HELD"
    },
    {
      "seatId": 3,
      "section": "A",
      "row": 1,
      "number": 3,
      "status": "HELD"
    }
  ]
}
```

### 8. Crear Orden (Proceder al Pago)

```bash
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Idempotency-Key: order_1700000000000_abc123def" \
  -d '{
    "holdId": 1
  }'
```

**Respuesta (201 Created):**
```json
{
  "orderId": 1,
  "status": "PENDING",
  "total": 450.00,
  "createdAt": "2024-11-24T17:34:00Z",
  "paidAt": null
}
```

**Notas:**
- El header `X-Idempotency-Key` es obligatorio
- Debe ser único por usuario y evento
- Si se envía la misma key, devuelve la orden existente (idempotencia)

### 9. Obtener Detalles de la Orden

```bash
curl -X GET http://localhost:8080/api/orders/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Respuesta (200 OK):**
```json
{
  "orderId": 1,
  "status": "PAID",
  "total": 450.00,
  "createdAt": "2024-11-24T17:34:00Z",
  "paidAt": "2024-11-24T17:35:00Z"
}
```

### 10. Cancelar Reserva (Hold)

```bash
curl -X DELETE http://localhost:8080/api/holds/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Respuesta (204 No Content)**

---

## Códigos de Error

### 400 Bad Request
```json
{
  "status": 400,
  "message": "Validación fallida",
  "timestamp": "2024-11-24T17:30:00Z"
}
```

### 401 Unauthorized
```json
{
  "status": 401,
  "message": "Token inválido o expirado",
  "timestamp": "2024-11-24T17:30:00Z"
}
```

### 404 Not Found
```json
{
  "status": 404,
  "message": "Recurso no encontrado",
  "timestamp": "2024-11-24T17:30:00Z"
}
```

### 409 Conflict
```json
{
  "status": 409,
  "message": "Asientos no disponibles: [1, 2]",
  "timestamp": "2024-11-24T17:30:00Z"
}
```

---

## Flujo Completo de Compra

```
1. Registrarse o Iniciar Sesión
   POST /auth/register o POST /auth/login
   ↓
2. Obtener Token JWT
   Guardar token en localStorage
   ↓
3. Listar Eventos
   GET /events
   ↓
4. Seleccionar Asientos
   POST /holds/events/{eventId}/create
   ↓
5. Crear Orden
   POST /orders con X-Idempotency-Key
   ↓
6. Procesar Pago
   Simulado automáticamente en backend
   ↓
7. Confirmar Orden
   GET /orders/{orderId}
   ↓
8. Descargar Boletos
   (Implementar endpoint adicional)
```

---

## Scripts PowerShell (Windows)

```powershell
# Set base URL
$baseUrl = "http://localhost:8080/api"
$token = "YOUR_TOKEN"

# Función para hacer requests
function Invoke-ApiCall {
    param(
        [string]$Method,
        [string]$Endpoint,
        [hashtable]$Body,
        [string]$IdempotencyKey
    )
    
    $headers = @{
        "Authorization" = "Bearer $token"
        "Content-Type" = "application/json"
    }
    
    if ($IdempotencyKey) {
        $headers["X-Idempotency-Key"] = $IdempotencyKey
    }
    
    $params = @{
        Uri = "$baseUrl$Endpoint"
        Method = $Method
        Headers = $headers
    }
    
    if ($Body) {
        $params["Body"] = $Body | ConvertTo-Json
    }
    
    Invoke-RestMethod @params
}

# Registrarse
$registerBody = @{
    name = "Test User"
    email = "test@example.com"
    password = "password123"
}

$response = Invoke-RestMethod -Uri "$baseUrl/auth/register" -Method POST `
    -Body ($registerBody | ConvertTo-Json) -ContentType "application/json"

$token = $response.token

# Crear reserva
$holdBody = @{
    seatIds = @(1, 2, 3)
}

Invoke-ApiCall -Method POST -Endpoint "/holds/events/1/create" -Body $holdBody

# Crear orden
$orderBody = @{
    holdId = 1
}

Invoke-ApiCall -Method POST -Endpoint "/orders" -Body $orderBody `
    -IdempotencyKey "order_test_001"
```

---

## Scripts Bash (Linux/macOS)

```bash
#!/bin/bash

BASE_URL="http://localhost:8080/api"
TOKEN=""

# Registrarse
register() {
    curl -X POST $BASE_URL/auth/register \
        -H "Content-Type: application/json" \
        -d '{
            "name": "Test User",
            "email": "test@example.com",
            "password": "password123"
        }' | jq .
}

# Iniciar sesión
login() {
    curl -X POST $BASE_URL/auth/login \
        -H "Content-Type: application/json" \
        -d '{
            "email": "test@example.com",
            "password": "password123"
        }' | jq .
}

# Crear reserva
create_hold() {
    local token=$1
    curl -X POST $BASE_URL/holds/events/1/create \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $token" \
        -d '{
            "seatIds": [1, 2, 3]
        }' | jq .
}

# Crear orden
create_order() {
    local token=$1
    local hold_id=$2
    local idempotency_key="order_test_$(date +%s)"
    
    curl -X POST $BASE_URL/orders \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $token" \
        -H "X-Idempotency-Key: $idempotency_key" \
        -d "{
            \"holdId\": $hold_id
        }" | jq .
}

# Ejecutar
TOKEN=$(register | jq -r '.token')
echo "Token: $TOKEN"

create_hold $TOKEN
```
