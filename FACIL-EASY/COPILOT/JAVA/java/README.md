# Gestión de Estudiantes (Java + Spring Boot + PostgreSQL)

Aplicación web para gestionar estudiantes y sus notas. Backend con Spring Boot (REST + JPA) y frontend simple en HTML/CSS/JS (estático). Persistencia en PostgreSQL.

## Requisitos

- Java 21
- Maven 3.9+
- PostgreSQL 13+

## Configuración

1. Crear base de datos en PostgreSQL:
   - Nombre sugerido: `gestion_estudiantes`
2. Definir variables de entorno (opcional, o edita `application.properties`):
   - Windows PowerShell:
     ```powershell
     $env:DB_URL = "jdbc:postgresql://localhost:5432/gestion_estudiantes"
     $env:DB_USERNAME = "postgres"
     $env:DB_PASSWORD = "postgres"
     ```

`application.properties` ya usa estos valores por defecto si no defines variables.

## Ejecutar

- Compilar y correr:
  ```powershell
  mvn -q spring-boot:run
  ```
- Abrir http://localhost:8080 para el frontend.
- API base: http://localhost:8080/api/students

## Endpoints principales

- GET `/api/students` – listar estudiantes
- GET `/api/students/{id}` – obtener por id
- POST `/api/students` – crear (body: { name, email })
- PUT `/api/students/{id}` – actualizar
- DELETE `/api/students/{id}` – eliminar
- POST `/api/students/{id}/grades` – agregar notas (body: { grades: number[] })
- GET `/api/students/{id}/average` – promedio del estudiante
- GET `/api/students/filter?minAverage=80` – filtrar por promedio mínimo

## Notas de implementación

- Relación `Student` (1) a `Grade` (N) con `orphanRemoval` y `cascade`.
- Promedio y filtrado calculados vía stream; si el dataset crece, puede optimizarse con consultas agregadas.
- Validación con `jakarta.validation`.

## Problemas comunes

- Error de conexión a DB: revisa URL/usuario/clave y que PostgreSQL esté en ejecución.
- Puerto ocupado 8080: cambia `server.port` en `application.properties`.

¡Listo! Modifica el frontend en `src/main/resources/static` según necesites.
