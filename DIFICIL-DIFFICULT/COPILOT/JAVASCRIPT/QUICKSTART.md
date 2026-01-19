# 🚀 Guía Rápida de Inicio

Esta guía te ayudará a poner en marcha la aplicación en menos de 5 minutos.

## Prerrequisitos

Asegúrate de tener instalado:
- ✅ Node.js 16 o superior
- ✅ PostgreSQL 13 o superior
- ✅ npm

## Pasos de Instalación

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar PostgreSQL

Crea la base de datos:

```bash
# Conectar a PostgreSQL
psql -U postgres

# Crear base de datos
CREATE DATABASE boleteria;

# Salir
\q
```

### 3. Configurar variables de entorno

El archivo `.env` ya está configurado con valores por defecto. 
Si tu PostgreSQL usa diferentes credenciales, edita `.env`:

```env
DB_USER=tu_usuario
DB_PASSWORD=tu_contraseña
```

### 4. Inicializar base de datos

```bash
npm run db:init
```

Este comando crea todas las tablas e inserta un usuario administrador:
- Email: `admin@boleteria.com`
- Password: `admin123`

### 5. (Opcional) Cargar datos de ejemplo

```bash
npm run db:seed
```

Esto crea:
- 2 recintos con asientos
- 3 eventos de ejemplo
- 2 usuarios de prueba (password: `user123`):
  - `juan@example.com`
  - `maria@example.com`

### 6. Iniciar la aplicación

```bash
npm start
```

La aplicación estará disponible en: **http://localhost:3000**

## 🎯 Primeros Pasos

### Como Usuario

1. Abre http://localhost:3000
2. Haz clic en "Registrarte" o usa un usuario de ejemplo
3. Explora los eventos disponibles
4. Selecciona un evento y elige tus asientos
5. Reserva y completa la compra

### Como Administrador

1. Inicia sesión con `admin@boleteria.com` / `admin123`
2. Haz clic en "Panel Admin"
3. Crea recintos y eventos

## 🧪 Ejecutar Tests

```bash
npm test
```

## 📖 Estructura de la Aplicación

### Frontend (HTML/CSS/JS)
- `/` - Listado de eventos
- `/login` - Inicio de sesión
- `/register` - Registro
- `/event.html?id=X` - Selección de asientos
- `/admin` - Panel de administración

### Backend (Node.js + PostgreSQL)
- Express.js para API REST
- PostgreSQL para persistencia
- JWT para autenticación
- SSE para actualizaciones en tiempo real

## 🔍 Características Destacadas

### Selección de Asientos
- Mapa interactivo con código de colores
- Actualización en tiempo real (SSE)
- Límite de 6 asientos por compra

### Reservas Temporales (TTL)
- Holds de 8 minutos
- Liberación automática al expirar
- Contador regresivo visible

### Pagos Simulados
- Procesamiento asíncrono (2-5 segundos)
- Idempotencia con `X-Idempotency-Key`
- Estados: PENDING → PAID/FAILED

### Sala de Espera
- Para eventos de alta demanda
- Admisión por lotes (10 usuarios/segundo)
- Token con TTL de 15 minutos

## 🐛 Solución de Problemas

### Error: "Cannot connect to PostgreSQL"
```bash
# Verificar que PostgreSQL esté corriendo
sudo service postgresql status

# O en Windows
pg_ctl status
```

### Error: "Port 3000 already in use"
```bash
# Cambiar el puerto en .env
PORT=3001
```

### Error: "relation 'users' does not exist"
```bash
# Reinicializar la base de datos
npm run db:init
```

## 📚 Documentación Completa

Para más detalles, consulta el [README.md](README.md) completo.

## 🎉 ¡Listo!

Ya puedes comenzar a usar la aplicación. Prueba:
1. Registrarte como usuario
2. Seleccionar asientos en un evento
3. Completar una compra
4. Ver el estado en tiempo real

---

**¿Preguntas?** Consulta el README.md o revisa los tests en `__tests__/`
