# Matriz de cumplimiento del sistema

## Requisitos funcionales RF

| Código | Requisito | Implementación |
|---|---|---|
| RF1 | Registro, inicio y cierre de sesión | `AuthController`, `LoginComponent`, `AuthService`, botón cerrar sesión en `LayoutComponent` |
| RF2 | Gestión de roles | Roles `ADMIN`, `ANALYST`, `VIEWER`, `UserController`, `@PreAuthorize` |
| RF3 | Monitoreo de eventos | `EventController`, `EventService`, pantalla `EventsComponent` |
| RF4 | Mapeo MITRE ATT&CK | `MitreTechnique`, `DetectionRule`, `DetectionEngineService`, pantalla MITRE |
| RF5 | Detección de exfiltración | Reglas para `T1567 Exfiltration Over Web Service` y cálculo de riesgo |
| RF6 | Alertas automáticas | `DetectionEngineService.createAlert`, `AlertController`, pantalla de alertas |
| RF7 | Dashboard | `DashboardService`, `DashboardController`, `DashboardComponent` |
| RF8 | Registro de incidentes | `Incident`, `IncidentController`, `IncidentsComponent` |
| RF9 | Reportes PDF/Excel | `ReportService`, `ReportController`, `ReportsComponent` |
| RF10 | Recomendaciones | Campo `recommendation` en MITRE/reglas/alertas e interfaz de alertas |

## Historias de usuario del Product Backlog

| HU | Historia cubierta | Implementación |
|---|---|---|
| HU0001 | Inicio de sesión seguro | Login con JWT y BCrypt |
| HU0002 | Visualizar historial de eventos | Tabla de eventos y endpoint `GET /api/events` |
| HU0003 | Recibir alertas sospechosas | Motor de detección genera alertas |
| HU0004 | Ver detalle de eventos sospechosos | Tabla de eventos muestra MITRE, riesgo, descripción y activo |
| HU0005 | Visualizar reportes de incidentes | Módulo reportes y dashboard |
| HU0006 | Filtrar eventos por fecha | Endpoint acepta `fromDate` y `toDate` |
| HU0007 | Modificar clasificación de riesgo | Endpoint `PATCH /api/events/{id}/risk` |
| HU0008 | Cerrar sesión | Limpieza de token en frontend |
| HU0009 | Ver eventos relacionados con MITRE | Eventos muestran técnica y pantalla MITRE |
| HU0010 | Buscar eventos por palabra clave | Filtro `keyword` en eventos |
| HU0011 | Estadísticas básicas | Dashboard con contadores y barras |
| HU0012 | Permisos según rol | Spring Security + guardas de API |
| HU0013 | Falsos positivos | Endpoint para marcar evento como `FALSE_POSITIVE` |
| HU0014 | Marcar eventos resueltos | Endpoint `PATCH /api/events/{id}/resolve` |
| HU0015 | Filtrar por tipo de incidente | Filtro `eventType` |
| HU0016 | Intentos fallidos en estaciones | Entidad `FailedAuthLog` con campo `source` para WEB_APP/WORKSTATION |
| HU0017 | Intentos fallidos de acceso web | Login fallido guarda registro |
| HU0018 | Detalles de intentos fallidos | Pantalla `AuthLogsComponent` |
| HU0019 | Filtrar por nivel de riesgo | Filtro `severity` |
| HU0020 | Generar reportes de incidentes | Descarga PDF y Excel |

## Requisitos no funcionales

- Seguridad: JWT, BCrypt, roles y CORS configurado.
- Privacidad: datos simulados, sin datos reales de estudiantes.
- Trazabilidad: evento → alerta → incidente → técnica MITRE.
- Mantenibilidad: reglas y técnicas MITRE editables desde backend.
- Compatibilidad: frontend Angular compatible con navegadores modernos.
- Escalabilidad: PostgreSQL con índices en eventos, alertas, incidentes, usuarios y MITRE.

## Mejora agregada: Módulo de Notificaciones

Se incorporó una funcionalidad adicional para la prevención de filtración de datos: el sistema genera mensajes de alerta cuando una alerta es de severidad alta o crítica. Esta mejora complementa RF6 Alertas automáticas y RF10 Recomendaciones, ya que comunica oportunamente el riesgo al administrador de TI.

Flujo:

Evento sospechoso → Alerta HIGH/CRITICAL → Notificación al administrador → Acción preventiva → Registro de evidencia.
