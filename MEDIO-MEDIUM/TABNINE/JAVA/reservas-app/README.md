
# Sistema de Reserva de Salas

Este es un proyecto de aplicación web full-stack para la reserva de salas, construido con Spring Boot en el backend y HTML, CSS y JavaScript vainilla en el frontend.

## Características

- **Autenticación de Usuarios**: Registro e inicio de sesión de usuarios con JWT (JSON Web Tokens).
- **Roles de Usuario**:
  - `USER`: Puede ver salas, hacer reservas y ver sus propias reservas.
  - `ADMIN`: Tiene todos los permisos de `USER` y además puede gestionar (crear, ver, actualizar, eliminar) las salas.
- **Gestión de Salas (CRUD)**: Los administradores pueden gestionar completamente las salas disponibles.
- **Sistema de Reservas**: Los usuarios pueden reservar una sala para un día y un horario específicos (mañana/tarde).
- **Visualización de Reservas**: Los usuarios pueden ver una lista de sus próximas reservas.
- **Seguridad**: Endpoints protegidos según el rol del usuario.
- **Base de Datos**: Utiliza H2 (en memoria) con migraciones gestionadas por Flyway.

## Tecnologías Utilizadas

- **Backend**:
  - Java 17
  - Spring Boot 3
  - Spring Security
  - Spring Data JPA (Hibernate)
  - Maven
  - H2 Database
  - Flyway (para migraciones de base de datos)
  - JJWT (para JSON Web Tokens)

- **Frontend**:
  - HTML5
  - CSS3
  - JavaScript (Vanilla, ES6+ Modules)

## Prerrequisitos

- JDK 17 o superior.
- Apache Maven 3.6 o superior.

## Cómo Ejecutar el Proyecto

1.  **Clonar el repositorio**:
    ```bash
    git clone <URL-del-repositorio>
    cd reservas-app
    ```

2.  **Compilar y ejecutar la aplicación con Maven**:
    ```bash
    mvn spring-boot:run
    ```
    La aplicación se iniciará y estará disponible en `http://localhost:8080`.

## Usuarios de Ejemplo

La base de datos se inicializa con los siguientes usuarios:

- **Usuario Normal**:
  - **Email**: `juan.perez@example.com`
  - **Contraseña**: `password`

- **Usuario Administrador**:
  - **Email**: `admin@example.com`
  - **Contraseña**: `adminpass`

## Estructura del Proyecto

El proyecto sigue una estructura estándar de Spring Boot:

- `src/main/java`: Contiene el código fuente de la aplicación (controladores, servicios, repositorios, etc.).
- `src/main/resources`:
  - `application.properties`: Fichero de configuración de Spring.
  - `static`: Contiene los archivos estáticos del frontend (HTML, CSS, JS).
  - `db/migration`: Contiene los scripts de migración de la base de datos (Flyway).
- `pom.xml`: Define las dependencias y la configuración del proyecto Maven.

## Endpoints de la API

- `POST /api/auth/register`: Registrar un nuevo usuario.
- `POST /api/auth/login`: Iniciar sesión y obtener un token JWT.
- `GET /api/rooms`: Obtener todas las salas (requiere autenticación).
- `GET /api/rooms/{id}`: Obtener detalles de una sala (requiere autenticación).
- `POST /api/rooms`: Crear una nueva sala (solo ADMIN).
- `PUT /api/rooms/{id}`: Actualizar una sala (solo ADMIN).
- `DELETE /api/rooms/{id}`: Eliminar una sala (solo ADMIN).
- `POST /api/reservations`: Crear una nueva reserva (requiere autenticación).
- `GET /api/reservations/my-reservations`: Obtener las reservas del usuario actual (requiere autenticación).
- `DELETE /api/reservations/{id}`: Cancelar una reserva (solo el propietario de la reserva).
