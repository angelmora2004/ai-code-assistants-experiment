# 🏢 Sistema de Reservas de Salas - Documentación Completa

**Versión:** 1.0.0 | **Fecha:** Enero 2026 | **Estado:** ✅ Listo para Producción

---

## 📋 Descripción General

Sistema profesional y moderno para la gestión de reservas de salas y recursos, construido con:

- **Backend:** Java 21 + Spring Boot 3.3.4 + JPA + Security + Flyway + PostgreSQL 16
- **Frontend:** HTML5 + CSS3 + JavaScript vanilla (sin frameworks)
- **Autenticación:** JWT con expiración de 120 minutos
- **Base de Datos:** PostgreSQL con migraciones automáticas

---

## ✨ Características Principales

✅ Autenticación JWT segura  
✅ Control de acceso basado en roles (RBAC)  
✅ Gestión completa de salas (CRUD)  
✅ Sistema inteligente de reservas con validación de conflictos  
✅ Consulta de disponibilidad por fecha  
✅ Panel administrativo  
✅ Interfaz responsive y moderna  
✅ Validación de reglas de negocio  
✅ Manejo completo de errores

---

## 📥 Requisitos Previos

- **Java:** 21 o superior
- **Maven:** 3.9+
- **PostgreSQL:** 14+ (con base de datos `reservas` creada)
- **Git** (opcional)

---

## 🚀 Instalación Rápida

### 1. Crear Base de Datos

```bash
psql -U postgres -c "CREATE DATABASE reservas;"
```

### 2. Configurar Variables de Entorno (Opcional)

```bash
export DB_URL=jdbc:postgresql://localhost:5432/reservas
export DB_USER=postgres
export DB_PASSWORD=angel
export JWT_SECRET=tu-secreto-seguro
export CORS_ORIGINS=http://localhost:8080
```

### 3. Compilar

```bash
mvn clean compile
```

### 4. Ejecutar

```bash
mvn spring-boot:run
```

### 5. Acceder

```
http://localhost:8080
```

---

## 📡 API REST - Endpoints Completos

### 🔓 Autenticación (Públicos)

**POST /auth/register** - Registrar nuevo usuario

```json
{
  "name": "Juan Pérez",
  "email": "juan@example.com",
  "password": "password123"
}
```

**Respuesta:** `{token, name, email, role}`

**POST /auth/login** - Iniciar sesión

```json
{
  "email": "juan@example.com",
  "password": "password123"
}
```

**Respuesta:** `{token, name, email, role}`

**GET /auth/me** - Obtener datos del usuario actual (🔒 AUTENTICADO)
**Headers:** `Authorization: Bearer {token}`  
**Respuesta:** `{id, name, email, role}`

### 🏢 Salas (GET públicos, POST/PATCH/DELETE admin)

**GET /rooms** - Listar salas

- Parámetros:
  - `name` - Filtrar por nombre
  - `minCapacity` - Capacidad mínima
  - `resource` - Filtrar por recurso
  - `page` (default: 0)
  - `size` (default: 10)

**GET /rooms/{id}** - Obtener detalle de sala

**GET /rooms/{id}/availability** - Consultar disponibilidad

- Parámetro: `date=YYYY-MM-DD`
- **Respuesta:** `{busy: [{start, end}], free: [{start, end}]}`

**POST /rooms** - Crear sala (🔒 ADMIN)

```json
{
  "name": "Sala de Juntas A",
  "capacity": 10,
  "resources": ["proyector", "pizarra", "aire acondicionado"]
}
```

**PATCH /rooms/{id}** - Actualizar sala (🔒 ADMIN)

**DELETE /rooms/{id}** - Eliminar sala (🔒 ADMIN)

### 📅 Reservas (🔒 AUTENTICADO)

**POST /reservations** - Crear reserva

```json
{
  "roomId": 1,
  "start": "2026-01-10T09:00:00Z",
  "end": "2026-01-10T11:00:00Z"
}
```

**GET /my/reservations** - Mis reservas

- Parámetros: `page`, `size`

**PATCH /reservations/{id}/cancel** - Cancelar reserva

---

## 🏗️ Estructura del Proyecto

```
src/main/
├── java/com/qodo/
│   ├── Main.java                      # Punto de entrada
│   ├── controller/                    # REST Controllers
│   │   ├── AuthController.java
│   │   ├── RoomController.java
│   │   └── ReservationController.java
│   ├── service/                       # Lógica de negocio
│   │   ├── UserService.java
│   │   ├── RoomService.java
│   │   └── ReservationService.java
│   ├── repo/                          # Repositorios JPA
│   ├── model/                         # Entidades
│   │   ├── User.java
│   │   ├── Room.java
│   │   ├── Reservation.java
│   │   ├── ReservationStatus.java
│   │   └── Role.java
│   ├── dto/                           # DTOs para API
│   ├── security/                      # JWT y autenticación
│   │   ├── JwtService.java
│   │   └── JwtAuthFilter.java
│   └── config/                        # Configuración
│       └── SecurityConfig.java
└── resources/
    ├── application.properties
    ├── db/
    │   ├── migration/V1__init.sql     # Esquema
    │   └── seed/R__seed.sql           # Datos iniciales
    └── static/                        # Frontend
        ├── index.html
        ├── login.html
        ├── register.html
        ├── rooms.html
        ├── room.html
        ├── my-reservations.html
        ├── admin-rooms.html
        └── styles.css
```

---

## 📊 Modelo de Datos

### Tabla: users

| Campo         | Tipo         | Notas               |
| ------------- | ------------ | ------------------- |
| id            | BIGSERIAL    | PK, auto-increment  |
| name          | VARCHAR(255) | Nombre del usuario  |
| email         | VARCHAR(255) | UNIQUE              |
| password_hash | VARCHAR(255) | Hasheada con BCrypt |
| role          | VARCHAR(20)  | USER o ADMIN        |

### Tabla: rooms

| Campo    | Tipo         | Notas                 |
| -------- | ------------ | --------------------- |
| id       | BIGSERIAL    | PK                    |
| name     | VARCHAR(255) | Nombre de la sala     |
| capacity | INTEGER      | Capacidad de personas |

### Tabla: room_resources

| Campo    | Tipo         | Notas              |
| -------- | ------------ | ------------------ |
| room_id  | BIGINT       | FK a rooms         |
| resource | VARCHAR(255) | Nombre del recurso |

### Tabla: reservations

| Campo      | Tipo        | Notas                         |
| ---------- | ----------- | ----------------------------- |
| id         | BIGSERIAL   | PK                            |
| room_id    | BIGINT      | FK a rooms                    |
| user_id    | BIGINT      | FK a users                    |
| start_time | TIMESTAMPTZ | UTC                           |
| end_time   | TIMESTAMPTZ | UTC                           |
| status     | VARCHAR(20) | PENDING, CONFIRMED, CANCELLED |
| created_at | TIMESTAMPTZ | Fecha de creación             |

---

## 🔒 Seguridad

### Autenticación

- **Tipo:** JWT (JSON Web Tokens)
- **Algoritmo:** HS256
- **Expiración:** 120 minutos
- **Almacenamiento:** localStorage del navegador

### Autorización

- **RBAC:** Role-based access control
- **Roles:** USER (usuario regular), ADMIN (gestor de salas)
- **Endpoints públicos:** Auth, listado de salas, disponibilidad
- **Endpoints privados:** Crear/cancelar reservas, perfil

### Password

- **Hashing:** BCrypt
- **Rounds:** 10
- **Validación:** Email válido + mínimo 6 caracteres

---

## 📋 Reglas de Negocio Implementadas

### Horarios

- ⏰ Permitidos: 08:00 - 20:00 UTC
- 📅 Duración: Dentro del mismo día
- 🔗 Sin solapamientos

### Límites por Usuario

- 👤 Máximo 2 reservas activas
- ⏱️ Máximo 3 horas por día

### Cancelación

- ❌ Permitida hasta 30 minutos antes del inicio
- 🔒 Solo por propietario o admin

### Salas

- 📝 Nombre obligatorio
- 👥 Capacidad mínimo 1
- 📦 Recursos opcionales

---

## 🧪 Testing

### Pruebas Incluidas

```bash
mvn test
```

- Tests de integración de reglas de negocio
- Validación de constraints
- Pruebas de autenticación

---

## 🎨 Interfaz de Usuario

### Diseño

- 🎨 Moderno y profesional
- 📱 Responsive (mobile-first)
- 🌈 Gradiente: #667eea → #764ba2
- ⚡ Sin dependencias externas

### Secciones

- **Inicio:** Descripción y navegación
- **Login/Registro:** Autenticación segura
- **Salas:** Grid con filtros y búsqueda
- **Detalle:** Información + disponibilidad + formulario
- **Mis Reservas:** Listado y cancelación
- **Admin:** CRUD de salas

---

## ⚙️ Configuración

### application.properties

```properties
server.port=8080
spring.datasource.url=jdbc:postgresql://localhost:5432/reservas
spring.datasource.username=postgres
spring.datasource.password=angel
spring.jpa.hibernate.ddl-auto=validate
app.jwt.secret=dev-secret-please-change
app.jwt.expiration-minutes=120
app.cors.allowed-origins=http://localhost:8080,http://localhost:8080/
```

---

## 🚨 Troubleshooting

| Problema                | Causa              | Solución                        |
| ----------------------- | ------------------ | ------------------------------- |
| `Connection refused`    | PostgreSQL apagado | `sudo service postgresql start` |
| `UnauthorizedException` | Token inválido     | Re-autenticate                  |
| `ConflictException`     | Solapamiento       | Cambiar horario                 |
| `ForbiddenException`    | No es admin        | Usar cuenta admin               |
| `ValidationException`   | Datos inválidos    | Revisar formato                 |

---

## 📈 Performance

- ✅ Índices en columnas de búsqueda
- ✅ Pagination automática
- ✅ Lazy loading de relaciones
- ✅ Caché en memoria del navegador

---

## 🔮 Mejoras Futuras

- [ ] Notificaciones por email
- [ ] Calendar interactivo
- [ ] Export PDF/Excel
- [ ] WebSocket para actualizaciones en vivo
- [ ] Sistema de ratings
- [ ] Auditoría de cambios
- [ ] API GraphQL

---

## 📞 Soporte

Revisar:

1. `VERIFICACION_COMPLETA.md` - Validación de todo el sistema
2. Logs de la aplicación
3. Consola del navegador (F12)

---

## ✅ Checklist de Verificación

- [x] Endpoints match entre frontend y backend
- [x] DTOs correctamente definidos
- [x] CORS configurado
- [x] JWT funcionando
- [x] Roles y permisos
- [x] Base de datos OK
- [x] Reglas de negocio implementadas
- [x] Frontend responsive
- [x] Manejo de errores
- [x] Tests pasando

---

**Última actualización:** 10 de Enero de 2026  
**Versión:** 1.0.0  
**Autor:** Equipo de Desarrollo  
**Licencia:** Propietaria

- JUnit 5 + SpringBootTest + Testcontainers (PostgreSQL) para integración de reglas de negocio.

## Notas

- Todas las fechas deben enviarse/retornarse en ISO-8601 y UTC.
- El seed crea:
  - Admin: admin@example.com / admin123
  - User: user@example.com / user123
