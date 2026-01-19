# API Examples

Ejemplos de uso de la API REST del sistema de reservas.

## Autenticación

### Registrar nuevo usuario
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "María García",
  "email": "maria@example.com",
  "password": "securepass123"
}
```

**Respuesta exitosa (201):**
```json
{
  "id": 3,
  "name": "María García",
  "email": "maria@example.com",
  "role": "USER"
}
```

### Iniciar sesión
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Respuesta exitosa (200):**
```json
{
  "user": {
    "id": 2,
    "name": "John Doe",
    "email": "user@example.com",
    "role": "USER"
  },
  "token": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

### Obtener usuario actual
```http
GET /api/me
Cookie: token=a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Respuesta (200):**
```json
{
  "id": 2,
  "name": "John Doe",
  "email": "user@example.com",
  "role": "USER"
}
```

### Cerrar sesión
```http
POST /api/auth/logout
Cookie: token=a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Respuesta (204):** Sin contenido

## Salas

### Listar salas (con paginación y filtros)
```http
GET /api/rooms?page=0&size=10&search=conferencia&minCapacity=15&resource=WiFi
```

**Respuesta (200):**
```json
{
  "rooms": [
    {
      "id": 1,
      "name": "Sala de Conferencias A",
      "capacity": 20,
      "resources": ["Proyector", "Pizarra", "WiFi", "Videoconferencia"]
    }
  ],
  "total": 1,
  "page": 0,
  "size": 10
}
```

### Obtener sala por ID
```http
GET /api/rooms/1
```

**Respuesta (200):**
```json
{
  "id": 1,
  "name": "Sala de Conferencias A",
  "capacity": 20,
  "resources": ["Proyector", "Pizarra", "WiFi", "Videoconferencia"]
}
```

### Crear sala (solo ADMIN)
```http
POST /api/rooms
Content-Type: application/json
Cookie: token=admin-token-here

{
  "name": "Sala de Capacitación",
  "capacity": 25,
  "resources": ["Proyector", "Pizarra", "WiFi", "Sistema de Audio"]
}
```

**Respuesta exitosa (201):**
```json
{
  "id": 5,
  "name": "Sala de Capacitación",
  "capacity": 25,
  "resources": ["Proyector", "Pizarra", "WiFi", "Sistema de Audio"]
}
```

### Actualizar sala (solo ADMIN)
```http
PATCH /api/rooms/5
Content-Type: application/json
Cookie: token=admin-token-here

{
  "name": "Sala de Capacitación Avanzada",
  "capacity": 30,
  "resources": ["Proyector", "Pizarra", "WiFi", "Sistema de Audio", "Cafetera"]
}
```

**Respuesta (200):**
```json
{
  "id": 5,
  "name": "Sala de Capacitación Avanzada",
  "capacity": 30,
  "resources": ["Proyector", "Pizarra", "WiFi", "Sistema de Audio", "Cafetera"]
}
```

### Eliminar sala (solo ADMIN)
```http
DELETE /api/rooms/5
Cookie: token=admin-token-here
```

**Respuesta (204):** Sin contenido

### Ver disponibilidad de sala
```http
GET /api/rooms/1/availability?date=2025-11-12
```

**Respuesta (200):**
```json
[
  {
    "start": "2025-11-12T08:00:00Z",
    "end": "2025-11-12T09:00:00Z",
    "type": "free"
  },
  {
    "start": "2025-11-12T09:00:00Z",
    "end": "2025-11-12T10:00:00Z",
    "type": "occupied"
  },
  {
    "start": "2025-11-12T10:00:00Z",
    "end": "2025-11-12T20:00:00Z",
    "type": "free"
  }
]
```

## Reservas

### Listar reservas (con filtros opcionales)
```http
GET /api/reservations?roomId=1&date=2025-11-12&page=0&size=10
```

**Respuesta (200):**
```json
[
  {
    "id": 1,
    "roomId": 1,
    "userId": 2,
    "start": "2025-11-12T09:00:00Z",
    "end": "2025-11-12T10:00:00Z",
    "status": "CONFIRMED",
    "createdAt": "2025-11-11T10:30:00Z"
  }
]
```

### Crear reserva
```http
POST /api/reservations
Content-Type: application/json
Cookie: token=user-token-here

{
  "roomId": 1,
  "start": "2025-11-12T14:00:00Z",
  "end": "2025-11-12T15:30:00Z"
}
```

**Respuesta exitosa (201):**
```json
{
  "id": 10,
  "roomId": 1,
  "userId": 2,
  "start": "2025-11-12T14:00:00Z",
  "end": "2025-11-12T15:30:00Z",
  "status": "CONFIRMED",
  "createdAt": "2025-11-11T12:00:00Z"
}
```

**Error - Conflicto (409):**
```json
{
  "error": "Reservation conflicts with existing reservation"
}
```

**Error - Fuera de horario (400):**
```json
{
  "error": "Reservations are only allowed between 08:00 and 20:00 UTC"
}
```

**Error - Límite excedido (400):**
```json
{
  "error": "User has reached maximum of 2 active reservations"
}
```

### Ver mis reservas
```http
GET /api/my/reservations
Cookie: token=user-token-here
```

**Respuesta (200):**
```json
[
  {
    "id": 1,
    "roomId": 1,
    "userId": 2,
    "start": "2025-11-12T09:00:00Z",
    "end": "2025-11-12T10:00:00Z",
    "status": "CONFIRMED",
    "createdAt": "2025-11-11T10:30:00Z"
  },
  {
    "id": 10,
    "roomId": 1,
    "userId": 2,
    "start": "2025-11-12T14:00:00Z",
    "end": "2025-11-12T15:30:00Z",
    "status": "CONFIRMED",
    "createdAt": "2025-11-11T12:00:00Z"
  }
]
```

### Cancelar reserva
```http
PATCH /api/reservations/10/cancel
Cookie: token=user-token-here
```

**Respuesta exitosa (200):**
```json
{
  "id": 10,
  "roomId": 1,
  "userId": 2,
  "start": "2025-11-12T14:00:00Z",
  "end": "2025-11-12T15:30:00Z",
  "status": "CANCELLED",
  "createdAt": "2025-11-11T12:00:00Z"
}
```

**Error - Demasiado tarde (400):**
```json
{
  "error": "Cannot cancel reservation less than 30 minutes before start time"
}
```

**Error - No es el dueño (403):**
```json
{
  "error": "You can only cancel your own reservations"
}
```

## Códigos de Estado HTTP

| Código | Significado | Cuándo ocurre |
|--------|-------------|---------------|
| 200 | OK | Operación exitosa |
| 201 | Created | Recurso creado exitosamente |
| 204 | No Content | Operación exitosa sin contenido de respuesta |
| 400 | Bad Request | Validación fallida, datos incorrectos |
| 401 | Unauthorized | No autenticado, token inválido o ausente |
| 403 | Forbidden | Autenticado pero sin permisos (ej: USER intentando crear sala) |
| 404 | Not Found | Recurso no encontrado |
| 409 | Conflict | Conflicto de negocio (ej: reserva solapada) |
| 500 | Internal Server Error | Error del servidor |

## Notas Importantes

### Formatos de Fecha/Hora
- Todas las fechas y horas están en **UTC**
- Formato: **ISO-8601** (`YYYY-MM-DDTHH:mm:ssZ`)
- Ejemplo: `2025-11-12T14:30:00Z`

### Autenticación
- El token se envía como cookie o en header `Authorization: Bearer {token}`
- Las cookies tienen duración de 24 horas
- Después del logout, el token queda inválido

### Paginación
- Parámetros: `page` (empezando en 0) y `size`
- Valores por defecto: `page=0`, `size=10`
- La respuesta incluye `total` para calcular total de páginas

### Reglas de Negocio
- Horario: 08:00 - 20:00 UTC
- Max. 2 reservas activas por usuario
- Max. 3 horas reservadas por día por usuario
- Cancelación: mínimo 30 minutos antes del inicio
