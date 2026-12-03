# MediConnect

### Sistema web de gestión y reserva de citas médicas

MediConnect es una aplicación web orientada a facilitar la gestión de citas médicas, permitiendo a los pacientes consultar profesionales de salud, revisar horarios disponibles y gestionar sus reservas. Asimismo, proporciona a los médicos herramientas para administrar su disponibilidad de atención.

## 1. Información del proyecto

| Campo | Descripción |
|---|---|
| Nombre | MediConnect |
| Tipo | Aplicación web |
| Responsable | Gave Arias, Antony Piero |
| Backend | Node.js + Express |
| Frontend | React + TypeScript |
| Base de datos | PostgreSQL |
| ORM | Prisma |
| Repositorio | GitHub |

## 2. Tecnologías utilizadas

**Frontend**
- React 19
- TypeScript
- Vite
- React Router DOM
- CSS

**Backend**
- Node.js
- Express 5
- Prisma ORM 7
- PostgreSQL
- JSON Web Token (JWT)
- bcryptjs
- Zod
- Helmet
- CORS

## 3. Funcionalidades principales

### Paciente
- Registro e inicio de sesión.
- Consulta de médicos disponibles.
- Filtrado por especialidad.
- Consulta de horarios disponibles.
- Reserva de citas médicas.
- Consulta del historial de citas.
- Cancelación de reservas.

### Médico
- Inicio de sesión.
- Panel de gestión médica.
- Registro de nuevos horarios de atención.
- Consulta de la agenda de disponibilidad.
- Bloqueo y habilitación de horarios.
- Visualización de citas reservadas.

### API
- Autenticación y autorización.
- Gestión de usuarios y perfiles médicos.
- Consulta de especialidades.
- Gestión de disponibilidad médica.
- Administración de citas médicas.
- Validación de datos de entrada.

## 4. Arquitectura del proyecto

El sistema utiliza una arquitectura cliente-servidor.

- **Frontend:** presenta la interfaz de usuario y consume los servicios de la API.
- **Backend:** procesa las solicitudes, aplica las reglas de negocio y gestiona la autenticación.
- **Base de datos:** almacena usuarios, perfiles médicos, especialidades, horarios y citas.

## 5. Estructura del repositorio

```text
MediConnect/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── package.json
│   └── prisma7.config.ts
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
│
├── .gitignore
└── README.md
```

## 6. Requisitos de instalación

Antes de ejecutar el proyecto se necesita:

- Node.js y npm.
- PostgreSQL.
- Git.
- Un editor de código, preferentemente Visual Studio Code.

## 7. Instalación y configuración

### 7.1. Clonar el repositorio

```bash
git clone https://github.com/Piero372/MediConnect.git
cd MediConnect
```

### 7.2. Configurar el backend

```bash
cd backend
npm ci
```

Crear el archivo `.env` a partir de `.env.example` y completar las credenciales de PostgreSQL y la clave JWT.

Generar Prisma y aplicar las migraciones:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
```

Iniciar el servidor:

```bash
npm run dev
```

El backend se ejecutará en:

`http://localhost:3000`

### 7.3. Configurar el frontend

En otra terminal:

```bash
cd frontend
npm ci
```

Crear el archivo `.env` a partir de `.env.example`.

Iniciar la aplicación:

```bash
npm run dev -- --port 5174 --strictPort
```

El frontend estará disponible en:

`http://localhost:5174`

## 8. Configuración de la API

La dirección base de la API es:

`http://localhost:3000/api`

Endpoint de comprobación del servidor:

`GET /api/health`

Respuesta esperada:

```json
{
  "ok": true
}
```

## 9. Seguridad

El proyecto incorpora mecanismos de protección y control:

- Autenticación mediante JWT.
- Protección de contraseñas mediante bcryptjs.
- Validación de información mediante Zod.
- Protección de cabeceras HTTP mediante Helmet.
- Configuración de CORS.
- Protección de rutas según autenticación y roles.

Las credenciales y claves privadas deben mantenerse en archivos `.env`, excluidos del repositorio mediante `.gitignore`.

## 10. Verificación del proyecto

Para comprobar el frontend:

```bash
cd frontend
npm run lint
npm run build
```

El backend cuenta con un script de desarrollo y un script de producción. Las pruebas automatizadas del backend todavía requieren configuración.

## 11. Estado del proyecto

MediConnect cuenta con módulos de autenticación, gestión de médicos, disponibilidad de horarios y reservas de citas médicas.

El proyecto se encuentra en etapa de consolidación y documentación para su presentación académica.

## 12. Autoría

**Desarrollador:** Gave Arias, Antony Piero.

**Repositorio oficial:**

https://github.com/Piero372/MediConnect

---

*MediConnect – Tu salud, conectada contigo.*