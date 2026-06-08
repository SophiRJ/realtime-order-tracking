# Tracking de Pedidos en Tiempo Real

Sistema de seguimiento de pedidos en tiempo real con roles diferenciados (Admin / Viewer), autenticación JWT y comunicación mediante WebSockets vía SignalR.

Desarrollado como proyecto del **Máster en Desarrollo Full Stack + Arquitecturas Cloud — Tajamar Tech 2025-2026**.

---

## Stack técnico

| Capa | Tecnología |
|---|---|
| Frontend | Angular 17 (Standalone Components, Signals, RxJS) |
| Backend | ASP.NET Core 8 Web API |
| Tiempo real | SignalR (WebSockets) |
| Base de datos | Azure Cosmos DB for NoSQL (Serverless) |
| Autenticación | JWT Bearer con roles (Admin / Viewer) |

---

## Arquitectura

```
Angular (SPA)
  │── HTTP (REST + JWT)  ──► ASP.NET Core 8
  └── WebSocket (SignalR) ──►   │── OrderHub (SignalR)
                                └── Azure Cosmos DB
```

El flujo en tiempo real es:
1. El admin cambia el estado de un pedido vía API REST
2. El backend guarda el cambio en Cosmos DB
3. El mismo endpoint emite el evento por SignalR a todos los clientes conectados
4. Todos los dashboards se actualizan en menos de 100ms sin recargar la página

---

## Estructura del proyecto

```
/backend/TrackingApi     → ASP.NET Core Web API + SignalR Hub + JWT
  ├── Controllers/        → OrdersController, AuthController
  ├── Hubs/               → OrderHub (SignalR)
  ├── Models/             → Order, AuthModels
  └── Services/           → CosmosDbService, JwtService

/frontend/src/app        → Angular 17 SPA
  ├── core/services/      → signalr.service, auth.service, orders.service
  ├── core/interceptors/  → auth.interceptor (JWT automático)
  ├── core/guards/        → auth.guard
  └── features/           → dashboard, login

/scripts                 → Simulador Python para demo
```

---

## Ejecutar en local

### Requisitos previos

- .NET 8 SDK
- Node.js 18+ y Angular CLI (`npm install -g @angular/cli`)
- Python 3.x (solo para el simulador)
- Una cuenta de Azure Cosmos DB (o el emulador local)

### 1. Configurar secretos del backend

Las credenciales **nunca van en el código**. Se gestionan con .NET User Secrets:

```bash
cd backend/TrackingApi

dotnet user-secrets set "Jwt:Key" "TU_CLAVE_JWT_SECRETA_MINIMO_32_CARACTERES"
dotnet user-secrets set "CosmosDb:ConnectionString" "AccountEndpoint=https://TU_CUENTA.documents.azure.com:443/;AccountKey=TU_KEY;"
```

### 2. Arrancar el backend

```bash
cd backend/TrackingApi
$env:ASPNETCORE_ENVIRONMENT="Development"   # PowerShell
dotnet run
```

API disponible en `http://localhost:5000`  
Swagger en `http://localhost:5000/swagger`

### 3. Arrancar el frontend

```bash
cd frontend
npm install
ng serve
```

App disponible en `http://localhost:4200`

### 4. Simulador de pedidos (opcional)

```bash
cd scripts
pip install requests
python simulate_orders.py
```

El simulador crea pedidos automáticamente y avanza sus estados para demostrar el tiempo real.

---

## Usuarios de demo

| Usuario | Contraseña | Rol |
|---|---|---|
| admin | admin123 | Admin — puede crear pedidos y cambiar estados |
| viewer | viewer123 | Viewer — solo lectura |

Los usuarios están definidos en `AuthController.cs`. En producción se sustituirían por una base de datos de usuarios.

---

## Características principales

- Dashboard en tiempo real con actualización instantánea vía SignalR
- Roles diferenciados: interfaz azul (Admin) vs. púrpura (Viewer)
- Historial de estados con timestamps para trazabilidad completa
- Formulario de nuevo pedido (solo Admin)
- Feed de actividad reciente
- JWT transmitido como query parameter en el handshake de WebSockets
- Credenciales gestionadas con .NET User Secrets (nunca hardcodeadas)

---

## Obstáculos técnicos resueltos

**SignalR y JWT**: WebSockets no permite cabeceras HTTP en el handshake. El token se pasa como query parameter (`?access_token=...`) y se lee en el middleware con `OnMessageReceived`.

**Enums como strings**: C# serializa enums como números por defecto. Se añadió `JsonStringEnumConverter` en `Program.cs` y `[Newtonsoft.Json.JsonConverter]` en el modelo para garantizar que el frontend recibe `"Pending"` en lugar de `0`.

**User Secrets solo en Development**: Los User Secrets solo se cargan cuando `ASPNETCORE_ENVIRONMENT=Development`. Si se lanza el servidor sin esta variable, las credenciales son null y Cosmos DB falla al conectar.

---

## Autor

**Sofia Rojas**  
Máster Desarrollo Full Stack + Arquitecturas Cloud — Tajamar Tech 2025-2026
