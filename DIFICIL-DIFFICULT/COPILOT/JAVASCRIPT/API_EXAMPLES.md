# Ejemplos de Uso de la API

Este documento contiene ejemplos prácticos de cómo usar la API con curl y JavaScript.

## Autenticación

### Registro de Usuario

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Juan Pérez",
    "email": "juan@example.com",
    "password": "secure123"
  }'
```

Respuesta:

```json
{
  "user": {
    "id": 1,
    "name": "Juan Pérez",
    "email": "juan@example.com",
    "role": "USER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "juan@example.com",
    "password": "secure123"
  }'
```

### Obtener Perfil

```bash
curl http://localhost:3000/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Eventos

### Listar Eventos

```bash
curl http://localhost:3000/events
```

### Obtener Detalles de Evento

```bash
curl http://localhost:3000/events/1
```

### Obtener Asientos del Evento

```bash
curl http://localhost:3000/events/1/seats
```

## Holds (Reservas Temporales)

### Crear Hold

```bash
curl -X POST http://localhost:3000/events/1/holds \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "seatIds": [1, 2, 3]
  }'
```

Respuesta:

```json
{
  "holdId": 123,
  "expiresAt": "2025-10-19T16:00:00.000Z",
  "seats": [
    {
      "id": 1,
      "section": "VIP",
      "row_number": "A",
      "seat_number": "1",
      "price": "100.00"
    },
    ...
  ]
}
```

### Liberar Hold

```bash
curl -X DELETE http://localhost:3000/holds/123 \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Órdenes

### Crear Orden

```bash
curl -X POST http://localhost:3000/orders \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: unique-key-12345" \
  -d '{
    "holdId": 123
  }'
```

Respuesta:

```json
{
  "id": 456,
  "user_id": 1,
  "event_id": 1,
  "hold_id": 123,
  "total": "300.00",
  "status": "PENDING",
  "idempotency_key": "unique-key-12345",
  "created_at": "2025-10-19T15:45:00.000Z"
}
```

### Obtener Orden

```bash
curl http://localhost:3000/orders/456 \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Obtener Mis Órdenes

```bash
curl http://localhost:3000/orders/user/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Cola (Queue)

### Entrar a la Cola

```bash
curl -X POST http://localhost:3000/queue/events/1/enter \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Respuesta:

```json
{
  "queueId": 789,
  "position": 15,
  "admitted": false,
  "queueToken": null
}
```

### Obtener Estado de Cola

```bash
curl http://localhost:3000/queue/789 \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Administración (Requiere rol ADMIN)

### Crear Recinto

```bash
curl -X POST http://localhost:3000/admin/venues \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Teatro Principal",
    "layout": {
      "sections": [
        {
          "name": "VIP",
          "rows": 5,
          "seatsPerRow": 10
        },
        {
          "name": "General",
          "rows": 10,
          "seatsPerRow": 15
        }
      ]
    }
  }'
```

### Crear Evento

```bash
curl -X POST http://localhost:3000/admin/events \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "venueId": 1,
    "name": "Concierto de Rock",
    "startAt": "2025-12-31T20:00:00.000Z",
    "highDemand": true,
    "pricingTiers": [
      {
        "section": "VIP",
        "price": 150.00
      },
      {
        "section": "General",
        "price": 75.00
      }
    ]
  }'
```

### Actualizar Evento

```bash
curl -X PUT http://localhost:3000/admin/events/1 \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "AGOTADO"
  }'
```

### Eliminar Evento

```bash
curl -X DELETE http://localhost:3000/admin/events/1 \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

## Server-Sent Events (SSE)

### Stream de Evento (JavaScript)

```javascript
const eventSource = new EventSource("http://localhost:3000/events/1/stream");

eventSource.addEventListener("SeatHeld", (e) => {
  const data = JSON.parse(e.data);
  console.log("Asiento reservado:", data.seatId);
});

eventSource.addEventListener("SeatReleased", (e) => {
  const data = JSON.parse(e.data);
  console.log("Asiento liberado:", data.seatId);
});

eventSource.addEventListener("SeatSold", (e) => {
  const data = JSON.parse(e.data);
  console.log("Asiento vendido:", data.seatId);
});

eventSource.addEventListener("EventSoldOut", (e) => {
  console.log("Evento agotado!");
});
```

### Stream de Orden (JavaScript)

```javascript
const orderSource = new EventSource("http://localhost:3000/orders/456/stream");

orderSource.addEventListener("PaymentProcessing", (e) => {
  console.log("Procesando pago...");
});

orderSource.addEventListener("PaymentSucceeded", (e) => {
  const data = JSON.parse(e.data);
  console.log("Pago exitoso!", data);
});

orderSource.addEventListener("PaymentFailed", (e) => {
  console.log("Pago fallido");
});

orderSource.addEventListener("OrderExpired", (e) => {
  console.log("Orden expirada");
});
```

### Stream de Cola (JavaScript)

```javascript
const queueSource = new EventSource("http://localhost:3000/queue/789/stream");

queueSource.addEventListener("QueueUpdate", (e) => {
  const data = JSON.parse(e.data);
  console.log("Posición en cola:", data.position);

  if (data.admitted) {
    console.log("Admitido! Token:", data.queueToken);
    // Redirigir al evento con el token
  }
});
```

## Flujo Completo de Compra

```javascript
// 1. Login
const loginRes = await fetch("http://localhost:3000/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "juan@example.com",
    password: "secure123",
  }),
});
const { token } = await loginRes.json();

// 2. Ver eventos
const eventsRes = await fetch("http://localhost:3000/events");
const events = await eventsRes.json();

// 3. Ver asientos del evento
const seatsRes = await fetch(
  `http://localhost:3000/events/${events[0].id}/seats`
);
const seats = await seatsRes.json();

// 4. Seleccionar asientos disponibles
const availableSeats = seats
  .filter((s) => s.status === "AVAILABLE")
  .slice(0, 3);
const seatIds = availableSeats.map((s) => s.id);

// 5. Crear hold
const holdRes = await fetch(
  `http://localhost:3000/events/${events[0].id}/holds`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ seatIds }),
  }
);
const hold = await holdRes.json();

// 6. Crear orden
const orderRes = await fetch("http://localhost:3000/orders", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-Idempotency-Key": `order-${Date.now()}`,
  },
  body: JSON.stringify({ holdId: hold.holdId }),
});
const order = await orderRes.json();

// 7. Escuchar estado del pago
const orderStream = new EventSource(
  `http://localhost:3000/orders/${order.id}/stream`
);
orderStream.addEventListener("PaymentSucceeded", () => {
  console.log("¡Compra exitosa!");
  orderStream.close();
});
```

## Códigos de Estado HTTP

- `200 OK` - Solicitud exitosa
- `201 Created` - Recurso creado exitosamente
- `400 Bad Request` - Error de validación
- `401 Unauthorized` - Token inválido o ausente
- `403 Forbidden` - Permisos insuficientes
- `404 Not Found` - Recurso no encontrado
- `409 Conflict` - Conflicto (ej: asientos ya reservados)
- `422 Unprocessable Entity` - Estado inválido (ej: hold expirado)
- `500 Internal Server Error` - Error del servidor

## Manejo de Errores

Todas las respuestas de error tienen el formato:

```json
{
  "error": "Descripción del error"
}
```

Para conflictos de asientos (409):

```json
{
  "error": "Some seats are no longer available",
  "conflictingSeats": [
    {
      "seatId": 1,
      "section": "VIP",
      "row": "A",
      "seat": "1",
      "status": "HELD"
    }
  ]
}
```

## Límites y Restricciones

- Máximo 6 asientos por compra
- Máximo 8 asientos por usuario y evento
- TTL de holds: 8 minutos (configurable)
- Timeout de pago: 120 segundos
- Rate de admisión de cola: 10 usuarios/segundo

## Tiempos en UTC e ISO-8601

Todas las fechas y horas se manejan en formato ISO-8601 en UTC:

```
2025-10-19T15:30:00.000Z
```

Para convertir a hora local en JavaScript:

```javascript
const utcDate = "2025-10-19T15:30:00.000Z";
const localDate = new Date(utcDate).toLocaleString();
```
