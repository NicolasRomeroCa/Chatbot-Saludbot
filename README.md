# SIVFI — SaludBot

## Sistema Inteligente para Reducir Tiempos de Espera en Citas Médicas con Especialistas

Proyecto de semillero de investigación — Universidad Iberoamericana
Autor: Nicolás Andrés Romero Carreño

---

## Descripción

SaludBot es un sistema conversacional web que permite a pacientes solicitar, consultar y cancelar citas médicas con especialistas, aplicando un algoritmo de priorización clínica automatizada. Incluye un panel administrativo para que el operador gestione el ciclo de vida completo de cada solicitud.

---

## Estructura del proyecto

Semillero/
├── chatbot/ # Frontend paciente (React + Vite)
├── admin/ # Panel administrativo (React + Vite)
├── servidor/ # Backend API REST (Node.js + Express)
├── docker-compose.yml
├── .env # Variables de entorno (no incluido en el repo)
└── README.md

---

## Stack tecnológico

| Capa          | Tecnología              |
| ------------- | ----------------------- |
| Frontend      | React + Vite            |
| Backend       | Node.js + Express       |
| Base de datos | MongoDB + Mongoose      |
| Autenticación | JWT                     |
| Correo        | Nodemailer + Gmail      |
| Contenedores  | Podman                  |
| Servidor web  | Nginx (en contenedores) |

---

## Funcionalidades principales

**Chatbot (paciente):**

- Flujo conversacional responsive — escritorio y móvil
- Solicitud de cita con adjunto obligatorio de orden médica PDF
- Algoritmo de priorización clínica automatizada (Alta / Media / Baja)
- Consulta de estado de cita por número de radicado
- Cancelación de cita con modal de confirmación
- Notificación por correo electrónico al registrar
- Autenticación JWT por número de documento
- Validación de radicado por documento del paciente

**Panel Admin (operador):**

- Login seguro con JWT (8 horas)
- Lista de citas ordenadas por prioridad
- Detalle completo de cada solicitud
- Descarga de orden médica PDF
- Gestión del ciclo de vida: Solicitada → Priorizada → Asignada → Atendida → Cancelada
- Observación obligatoria al cancelar (enviada al paciente por correo)
- Notificación automática por correo al cambiar estado
- Alerta cuando el paciente no tiene correo registrado
- Exportación de datos en CSV
- Responsive en móvil

---

## Algoritmo de priorización

| Puntaje | Nivel | Tiempo estimado de asignación |
| ------- | ----- | ----------------------------- |
| ≥ 11    | Alta  | Máximo 3 días                 |
| 6 - 10  | Media | Máximo 15 días                |
| < 6     | Baja  | Máximo 30 días                |

### Variables del algoritmo

| Variable              | Opciones                               | Puntos |
| --------------------- | -------------------------------------- | ------ |
| Dolor                 | Escala 1-5 (Sin dolor a Insoportable)  | 0 - 4  |
| Tiempo con síntomas   | < 1 semana / 1-3 semanas / > 3 semanas | 1 - 3  |
| Limitación funcional  | Sí                                     | 3      |
| Grupo prioritario     | Adulto mayor o discapacidad            | 2      |
| Reagendamiento previo | Sí                                     | 2      |
| Espera > 20 días      | Sí                                     | 2      |

---

## Requisitos previos

- Node.js v20+
- npm
- MongoDB (para entorno local)
- podman (para entorno podman)

---

## Opción 1 — Levantar en local

### 1. Clonar el repositorio

```bash
git clone https://github.com/NicolasRomeroCa/Chatbot-Saludbot.git
cd Chatbot-Saludbot
```

### 2. Configurar variables de entorno del servidor

Crea el archivo `servidor/.env`:
PORT=5000
MONGO_URI=mongodb://localhost:27017/chatbot
JWT_SECRET=sivfi_secret_key_2026
EMAIL_USER=tucorreo@gmail.com
EMAIL_PASS=tucontraseñadeaplicacion

> El `EMAIL_PASS` es una contraseña de aplicación de Gmail, no tu contraseña normal. Generala en: Cuenta de Google → Seguridad → Verificación en dos pasos → Contraseñas de aplicaciones.

### 3. Instalar dependencias y levantar el backend

```bash
cd servidor
npm install
node index.js
```

### 4. Crear el operador admin (solo la primera vez)

```bash
node crearAdmin.js
```

### 5. Levantar el chatbot

```bash
cd ../chatbot
npm install
npx vite --host
```

Disponible en: `http://localhost:5174`
Desde móvil (misma red WiFi): `http://TU_IP_LOCAL:5174`

### 6. Levantar el panel admin

```bash
cd ../admin
npm install
npx vite --host
```

Disponible en: `http://localhost:5173`

> **Nota importante:** Si accedes desde móvil, actualiza `BASE_URL` en `chatbot/src/services/api.js` y `admin/src/services/api.js` con tu IP local (ejectura `ipconfig` para verla). También verifica que el firewall de Windows permita los puertos 5000, 5173 y 5174.

---

## Opción 2 — Levantar con podman

### 1. Clonar el repositorio

```bash
git clone https://github.com/NicolasRomeroCa/Chatbot-Saludbot.git
cd Chatbot-Saludbot
```

### 2. Configurar variables de entorno

Crea el archivo `.env` en la raíz del proyecto:

EMAIL_USER=tucorreo@gmail.com
EMAIL_PASS=tucontraseñadeaplicacion

### 3. Levantar todos los servicios

```bash
podman compose up -d
```

Esto puede tardar unos minutos la primera vez.

### 4. Crear el operador admin (solo la primera vez)

```bash
podman cp servidor/crearAdmin.js sivfi_servidor:/app/crearAdmin.js
podman exec -it sivfi_servidor node crearAdmin.js
```

### 5. Acceder al sistema

| Servicio    | URL                              
| ----------- | ---------------------------------
| Chatbot     | https://chatbot-saludbot.vercel.app/
| Panel Admin | https://chatbot-saludbot-admin.vercel.app/            
| Backend API | https://sivfi-servidor.onrender.com/             
| Backend API | https://sivfi-servidor.onrender.com/api-docs/ 

Nota Técnica sobre el Servidor de Despliegue (Latencia de Reactivación Inicial): 
Debido a que la infraestructura de servicios API y el servidor Backend se encuentran alojados en capas de despliegue en la nube (Render y Vercel), la plataforma entra en estado de reposo (spin-down) tras periodos de inactividad. Por tal motivo, al ingresar por primera vez al enlace del Chatbot o del Panel Administrador, la respuesta inicial del servidor puede tomar entre 1 y 2 minutos mientras la instancia se reactiva. En caso de experimentar demora en la primera carga, se recomienda esperar un minuto y recargar la página (F5), tras lo cual el flujo conversacional y la administración de radicados operarán con normalidad.

## Comandos útiles podman

```bash
# Levantar todo
podman compose up

# Levantar con cambios en el código
podman compose up --build

# Detener (conserva datos)
podman compose down

# Detener y eliminar todos los datos
podman compose down -v
```
---
## Seguridad
- JWT con expiración de 30 minutos para pacientes
- JWT con expiración de 8 horas para el operador admin
- Tokens almacenados en `sessionStorage` (se limpian al cerrar pestaña)
- Radicados solo visibles para el documento que los generó
- Contraseña del operador encriptada con bcrypt
- Rutas protegidas con middleware de verificación JWT
---
## Trabajo futuro
- Integración con WhatsApp Business API (Twilio)
- Autenticación OTP por WhatsApp
