# Sistema de Boletería - Aplicación Java

## Descripción

Sistema completo de boletería desarrollado con **Java 21**, **Spring Boot 3.2.0** y **PostgreSQL**. Incluye funcionalidades avanzadas como reserva de asientos con TTL, cola de espera para eventos de alta demanda, pagos simulados con Stripe, y actualizaciones en tiempo real mediante Server-Sent Events (SSE).

## Características Principales

### Backend (Spring Boot 3.2.0)
- **Arquitectura por capas**: Controllers, Services, Repositories
- **Seguridad JWT**: Autenticación basada en tokens
- **Base de datos**: PostgreSQL con JPA/Hibernate
- **Transacciones ACID**: Control de concurrencia optimista
- **Sistema de Cola**: Gestión de demanda alta con tokens de acceso
- **TTL de Reservas**: Reservas temporales que expiran automáticamente
- **Pagos**: Integración simulada con Stripe
- **Tiempo Real**: Server-Sent Events para actualizaciones inmediatas
- **Pruebas**: JUnit 5 + Mockito con cobertura JaCoCo

### Frontend (HTML/CSS/JavaScript)
- **Diseño responsive**: Compatible con móviles y desktop
- **Actualización en tiempo real**: SSE para estado de asientos y órdenes
- **Interfaz intuitiva**: Selección visual de asientos por secciones
- **Gestión de sesiones**: Login/logout con tokens JWT

### Características Técnicas Avanzadas
- **Sistema de Bloqueos**: Prevents race conditions en selección de asientos
- **Versionado Optimista**: Control de concurrencia a nivel de entidad
- **Idempotencia**: Previene órdenes duplicadas
- **Límites de Usuario**: Máximo de asientos por usuario/evento
- **Cache de Sesión**: Gestión eficiente de estados temporales

## Requisitos Previos

- **Java 21** (OpenJDK o Oracle)
- **Maven 3.8+**
- **PostgreSQL 13+**
- **Node.js** (opcional, para desarrollo frontend)

## Configuración de Base de Datos

### 1. Instalación de PostgreSQL

Instala PostgreSQL desde [https://www.postgresql.org/download/](https://www.postgresql.org/download/)

### 2. Creación de Base de Datos

```sql
-- Conectar como superusuario postgres
psql -U postgres

-- Crear la base de datos
CREATE DATABASE boleteria_java;

-- Crear usuario (opcional)
CREATE USER boleteria_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE boleteria_java TO boleteria_user;
```

### 3. Configuración de Conexión

El archivo `src/main/resources/application.properties` ya está configurado:

```properties
# Database Configuration
spring.datasource.url=jdbc:postgresql://localhost:5432/boleteria_java
spring.datasource.username=postgres
spring.datasource.password=angel
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA/Hibernate Configuration
spring.jpa.hibernate.ddl-auto=create-drop
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.properties.hibernate.format_sql=true

# Application Configuration
app.hold.ttl-minutes=8
app.user.max-seats-per-event=8
app.jwt.secret=mySecretKey
app.jwt.expiration=86400000
app.payment.provider=stripe
app.payment.stripe.secret-key=sk_test_demo
```

**⚠️ Importante**: Actualiza las credenciales de la base de datos en `application.properties` según tu configuración local.

## Instalación y Ejecución

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd boleteria
```

### 2. Compilar y Ejecutar

```bash
# Compilar el proyecto
mvn clean compile

# Ejecutar las pruebas
mvn test

# Ejecutar la aplicación
mvn spring-boot:run
```

La aplicación estará disponible en: `http://localhost:8080`

### 3. Verificar la Instalación

```bash
# Verificar que la aplicación esté ejecutándose
curl http://localhost:8080/api/health

# Verificar eventos disponibles
curl http://localhost:8080/api/events
```

## Estructura del Proyecto

```
boleteria/
├── src/
│   ├── main/
│   │   ├── java/com/boleteria/
│   │   │   ├── config/          # Configuraciones (Security, CORS)
│   │   │   ├── controller/      # REST Controllers
│   │   │   ├── dto/            # Data Transfer Objects
│   │   │   ├── model/          # Entidades JPA
│   │   │   ├── repository/     # Repositorios Spring Data
│   │   │   ├── service/        # Lógica de negocio
│   │   │   ├── security/       # JWT y autenticación
│   │   │   └── Main.java       # Clase principal
│   │   └── resources/
│   │       ├── static/         # Archivos estáticos (CSS, JS, HTML)
│   │       └── application.properties
│   └── test/
│       └── java/               # Pruebas unitarias
├── target/                     # Archivos compilados
├── pom.xml                     # Configuración Maven
├── sonar-project.properties    # Configuración SonarQube
└── README.md
```

## API Documentation

### Autenticación

#### POST /api/auth/register
Registrar un nuevo usuario.

**Solicitud:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "contraseña123",
  "name": "Juan Pérez"
}
```

**Respuesta:**
```json
{
  "id": 1,
  "email": "usuario@ejemplo.com",
  "name": "Juan Pérez",
  "token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

#### POST /api/auth/login
Iniciar sesión.

**Solicitud:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "contraseña123"
}
```

### Eventos

#### GET /api/events
Obtener lista de eventos próximos.

**Respuesta:**
```json
[
  {
    "id": 1,
    "name": "Concierto de Rock",
    "description": "Gran concierto de rock...",
    "startAt": "2024-12-25T20:00:00Z",
    "venue": {
      "id": 1,
      "name": "Arena Principal"
    },
    "availableSeats": 450,
    "totalSeats": 500,
    "highDemand": false
  }
]
```

#### GET /api/events/{eventId}/seats
Obtener asientos disponibles para un evento.

**Respuesta:**
```json
{
  "event": { ... },
  "seats": [
    {
      "seatId": 1,
      "section": "A",
      "row": "1",
      "number": "1",
      "status": "AVAILABLE",
      "identifier": "A-1-1"
    }
  ],
  "pricing": {
    "A": 100.00,
    "B": 75.00,
    "C": 50.00
  },
  "availableSeats": 450,
  "totalSeats": 500
}
```

### Reservas (Holds)

#### POST /api/holds
Crear una reserva temporal de asientos.

**Solicitud:**
```json
{
  "eventId": 1,
  "seatIds": [1, 2, 3],
  "queueToken": "queue_token_if_required"
}
```

**Headers:**
```
Authorization: Bearer <jwt_token>
```

#### DELETE /api/holds/{holdId}
Liberar una reserva manual.

### Órdenes

#### POST /api/orders
Crear una orden de compra desde una reserva.

**Solicitud:**
```json
{
  "holdId": 1,
  "idempotencyKey": "unique_key_123"
}
```

#### GET /api/orders/{orderId}
Obtener detalles de una orden.

#### GET /api/users/me/orders
Obtener órdenes del usuario actual.

### Cola de Espera

#### POST /api/queue/{eventId}/join
Unirse a la cola de espera para eventos de alta demanda.

#### GET /api/queue/{eventId}/status
Verificar posición en la cola.

### Server-Sent Events (SSE)

#### GET /api/events/{eventId}/stream
Stream de actualizaciones en tiempo real para un evento.

#### GET /api/orders/{orderId}/stream
Stream de actualizaciones para una orden específica.

## Frontend - Páginas Disponibles

### 1. Página Principal (index.html)
- **URL**: `http://localhost:8080/`
- **Funcionalidad**: Lista de eventos disponibles, navegación principal

### 2. Página de Eventos (events.html)
- **URL**: `http://localhost:8080/events.html?eventId={id}`
- **Funcionalidad**: Selección de asientos, precios, reserva en tiempo real

### 3. Página de Login (login.html)
- **URL**: `http://localhost:8080/login.html`
- **Funcionalidad**: Autenticación de usuarios, registro

## Funcionalidades Avanzadas

### 1. Sistema de TTL (Time-To-Live)
Los asientos reservados se liberan automáticamente después de 8 minutos si no se completa la compra.

### 2. Control de Concurrencia
Utiliza versionado optimista y transacciones SERIALIZABLE para evitar condiciones de carrera.

### 3. Cola de Espera Inteligente
Para eventos de alta demanda, implementa un sistema de cola con tokens de acceso.

### 4. Actualizaciones en Tiempo Real
Server-Sent Events (SSE) proporcionan actualizaciones instantáneas del estado de asientos y órdenes.

### 5. Límites de Usuario
- Máximo 6 asientos por orden
- Máximo 8 asientos por usuario por evento

### 6. Idempotencia
Las órdenes incluyen claves de idempotencia para prevenir duplicados en caso de reintento.

## Pruebas

### Ejecutar Todas las Pruebas
```bash
mvn test
```

### Ejecutar Pruebas con Cobertura
```bash
mvn test jacoco:report
```

Ver reporte de cobertura en: `target/site/jacoco/index.html`

### Pruebas Incluidas
- **EventServiceTest**: Pruebas para gestión de eventos
- **HoldServiceTest**: Pruebas para sistema de reservas
- **OrderServiceTest**: Pruebas para procesamiento de órdenes

## Análisis de Código con SonarQube

### Configuración
```bash
# Instalar SonarQube (Docker recomendado)
docker run -d --name sonarqube -p 9000:9000 sonarqube:latest

# Ejecutar análisis
mvn clean verify sonar:sonar \
  -Dsonar.projectKey=boleteria-java \
  -Dsonar.host.url=http://localhost:9000 \
  -Dsonar.login=<your-token>
```

## Configuración para Producción

### Variables de Entorno Recomendadas
```bash
export SPRING_DATASOURCE_URL=jdbc:postgresql://prod-db:5432/boleteria
export SPRING_DATASOURCE_USERNAME=boleteria_user
export SPRING_DATASOURCE_PASSWORD=secure_production_password
export APP_JWT_SECRET=very_secure_secret_key_minimum_256_bits
export SPRING_PROFILES_ACTIVE=production
```

### Configuración de Seguridad
- Cambiar `app.jwt.secret` por una clave segura de al menos 256 bits
- Configurar HTTPS en el servidor de aplicaciones
- Implementar rate limiting para APIs públicas
- Configurar CORS según el dominio de producción

## Troubleshooting

### Problemas Comunes

#### 1. Error de Conexión a Base de Datos
```
Solution: Verificar que PostgreSQL esté ejecutándose y las credenciales sean correctas.
```

#### 2. Puerto 8080 en Uso
```bash
# Cambiar puerto en application.properties
server.port=8081
```

#### 3. Problemas de Memoria
```bash
# Aumentar memoria para Maven
export MAVEN_OPTS="-Xmx1024m"
```

## Contribución

### Proceso de Desarrollo
1. Fork del repositorio
2. Crear rama de feature: `git checkout -b feature/nueva-funcionalidad`
3. Commit cambios: `git commit -am 'Agregar nueva funcionalidad'`
4. Push a la rama: `git push origin feature/nueva-funcionalidad`
5. Crear Pull Request

### Estándares de Código
- Seguir las convenciones de Spring Boot
- Incluir pruebas unitarias para nuevas funcionalidades
- Documentar APIs con comentarios Javadoc
- Mantener cobertura de pruebas >80%

## Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## Contacto

Para preguntas o soporte, contactar a: [tu-email@ejemplo.com]

---

**Versión**: 1.0.0  
**Última actualización**: Octubre 2024  
**Tecnologías**: Java 21, Spring Boot 3.2.0, PostgreSQL, JWT, SSE, JUnit 5