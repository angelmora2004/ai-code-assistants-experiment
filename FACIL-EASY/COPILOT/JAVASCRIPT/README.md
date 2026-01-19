# 📚 Sistema de Gestión de Estudiantes y Notas

Aplicación web completa para gestionar estudiantes y sus calificaciones. Desarrollada con Node.js, Express, PostgreSQL y JavaScript vanilla.

## 🚀 Características

- ✅ **CRUD completo de estudiantes**: Crear, leer, actualizar y eliminar estudiantes
- 📝 **Gestión de notas**: Agregar, visualizar y eliminar notas para cada estudiante
- 📊 **Cálculo de promedios**: Cálculo automático y preciso de promedios
- 🔍 **Filtrado avanzado**: Filtrar estudiantes por promedio mínimo
- 📈 **Estadísticas detalladas**: Ver nota mínima, máxima, promedio y cantidad de notas
- 🎨 **Interfaz moderna**: Diseño responsive y atractivo
- ⚡ **Validaciones robustas**: Validación de datos tanto en frontend como backend
- 🔒 **Integridad de datos**: Restricciones y validaciones en la base de datos

## 🛠️ Tecnologías Utilizadas

### Backend

- **Node.js** - Entorno de ejecución
- **Express.js** - Framework web
- **PostgreSQL** - Base de datos relacional
- **pg** - Cliente de PostgreSQL para Node.js
- **dotenv** - Gestión de variables de entorno
- **cors** - Middleware para CORS

### Frontend

- **HTML5** - Estructura
- **CSS3** - Estilos y diseño responsive
- **JavaScript (ES6+)** - Lógica del cliente
- **Fetch API** - Comunicación con la API

## 📋 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

- [Node.js](https://nodejs.org/) (v14 o superior)
- [PostgreSQL](https://www.postgresql.org/) (v12 o superior)
- [npm](https://www.npmjs.com/) (incluido con Node.js)

## 📦 Instalación

### 1. Clonar o descargar el proyecto

```bash
cd JAVASCRIPT
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar PostgreSQL

#### Opción A: Usando psql (línea de comandos)

```bash
# Conectar a PostgreSQL
psql -U postgres

# Ejecutar el script de creación de la base de datos
\i database/schema.sql
```

#### Opción B: Usando pgAdmin

1. Abre pgAdmin
2. Crea una nueva base de datos llamada `gestion_estudiantes`
3. Abre el Query Tool
4. Copia y ejecuta el contenido del archivo `database/schema.sql`

### 4. Configurar variables de entorno

Copia el archivo `.env.example` a `.env`:

```bash
copy .env.example .env
```

Edita el archivo `.env` con tus credenciales de PostgreSQL:

```env
DB_USER=postgres
DB_HOST=localhost
DB_NAME=gestion_estudiantes
DB_PASSWORD=tu_contraseña_aqui
DB_PORT=5432

PORT=3000
NODE_ENV=development
```

## 🚀 Ejecución

### Modo desarrollo (con auto-reinicio)

```bash
npm run dev
```

### Modo producción

```bash
npm start
```

El servidor estará disponible en: **http://localhost:3000**

## 📁 Estructura del Proyecto

```
JAVASCRIPT/
├── config/
│   └── database.js          # Configuración de conexión a PostgreSQL
├── controllers/
│   ├── estudiantesController.js  # Lógica de negocio de estudiantes
│   └── notasController.js        # Lógica de negocio de notas
├── database/
│   └── schema.sql           # Script de creación de la base de datos
├── public/
│   ├── index.html          # Interfaz de usuario
│   ├── styles.css          # Estilos de la aplicación
│   └── app.js              # Lógica del cliente
├── routes/
│   ├── estudiantes.js      # Rutas de la API de estudiantes
│   └── notas.js            # Rutas de la API de notas
├── .env.example            # Plantilla de variables de entorno
├── .gitignore             # Archivos ignorados por Git
├── package.json           # Dependencias y scripts
├── README.md              # Este archivo
└── server.js              # Punto de entrada del servidor
```

## 🔌 API Endpoints

### Estudiantes

| Método | Endpoint                                       | Descripción                       |
| ------ | ---------------------------------------------- | --------------------------------- |
| GET    | `/api/estudiantes`                             | Obtener todos los estudiantes     |
| GET    | `/api/estudiantes/promedio`                    | Obtener estudiantes con promedios |
| GET    | `/api/estudiantes/filtrar?minPromedio={valor}` | Filtrar por promedio mínimo       |
| GET    | `/api/estudiantes/:id`                         | Obtener un estudiante por ID      |
| POST   | `/api/estudiantes`                             | Crear un nuevo estudiante         |
| PUT    | `/api/estudiantes/:id`                         | Actualizar un estudiante          |
| DELETE | `/api/estudiantes/:id`                         | Eliminar un estudiante            |

### Notas

| Método | Endpoint                                       | Descripción                      |
| ------ | ---------------------------------------------- | -------------------------------- |
| GET    | `/api/notas/estudiante/:estudianteId`          | Obtener notas de un estudiante   |
| GET    | `/api/notas/estudiante/:estudianteId/promedio` | Calcular promedio y estadísticas |
| POST   | `/api/notas/estudiante/:estudianteId`          | Agregar nota a un estudiante     |
| PUT    | `/api/notas/:id`                               | Actualizar una nota              |
| DELETE | `/api/notas/:id`                               | Eliminar una nota                |

## 📊 Modelo de Datos

### Tabla: estudiantes

```sql
- id (SERIAL PRIMARY KEY)
- nombre (VARCHAR(100))
- correo (VARCHAR(100) UNIQUE)
- fecha_creacion (TIMESTAMP)
```

### Tabla: notas

```sql
- id (SERIAL PRIMARY KEY)
- estudiante_id (INTEGER FK)
- nota (DECIMAL(5,2))
- fecha_creacion (TIMESTAMP)
```

### Vista: estudiantes_con_promedio

```sql
- id, nombre, correo, fecha_creacion
- promedio (AVG de notas)
- cantidad_notas (COUNT)
```

## 🎯 Casos de Uso

### 1. Crear un Estudiante

```javascript
POST /api/estudiantes
Body: {
  "nombre": "Juan Pérez",
  "correo": "juan@ejemplo.com"
}
```

### 2. Agregar Notas

```javascript
POST /api/notas/estudiante/1
Body: {
  "nota": 85.5
}
```

### 3. Filtrar por Promedio

```javascript
GET /api/estudiantes/filtrar?minPromedio=70
```

### 4. Obtener Estadísticas

```javascript
GET /api/notas/estudiante/1/promedio
Response: {
  "promedio": 85.5,
  "cantidad_notas": 5,
  "nota_minima": 70,
  "nota_maxima": 95
}
```

## ✨ Características Destacadas

### Validaciones

- ✅ Formato de correo electrónico
- ✅ Notas entre 0 y 100
- ✅ Campos obligatorios
- ✅ Correos únicos

### Cálculo de Promedios

- 📊 Promedio calculado con precisión de 2 decimales
- 📈 Actualización automática al agregar/eliminar notas
- 🎯 Vista optimizada en PostgreSQL para consultas rápidas

### Interfaz de Usuario

- 🎨 Diseño moderno y responsive
- 📱 Compatible con dispositivos móviles
- 🔔 Notificaciones toast para feedback
- ⚡ Carga dinámica sin recargar la página

## 🔒 Seguridad

- ✅ Validación de entrada en backend y frontend
- ✅ Prepared statements para prevenir SQL injection
- ✅ CORS configurado
- ✅ Variables de entorno para credenciales
- ✅ Manejo de errores robusto

## 🐛 Solución de Problemas

### Error de conexión a PostgreSQL

- Verifica que PostgreSQL esté corriendo
- Revisa las credenciales en el archivo `.env`
- Asegúrate de que la base de datos exista

### Error al instalar dependencias

```bash
# Limpiar caché de npm
npm cache clean --force
# Instalar nuevamente
npm install
```

### Puerto ya en uso

- Cambia el puerto en el archivo `.env`
- O detén el proceso que está usando el puerto 3000

## 📝 Notas Adicionales

- Las notas deben estar entre 0 y 100
- Los correos deben ser únicos
- Al eliminar un estudiante, se eliminan automáticamente todas sus notas (CASCADE)
- El promedio se muestra con 2 decimales de precisión

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Haz un fork del proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia ISC.

## 👤 Autor

Desarrollado como proyecto de tesis.

## 🙏 Agradecimientos

- Node.js y Express.js por el excelente framework
- PostgreSQL por la robusta base de datos
- La comunidad de desarrolladores por las herramientas open source

---

⭐ Si este proyecto te fue útil, considera darle una estrella en GitHub.
