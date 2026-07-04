# Aplicación Web de Ciberdefensa Táctica basada en MITRE ATT&CK

Proyecto completo con **backend Spring Boot**, **frontend Angular** y **base de datos PostgreSQL** para monitoreo de eventos, alertas, incidentes, dashboard, reportes y mapeo MITRE ATT&CK orientado a la prevención de exfiltración de datos en colegios.

## Tecnologías usadas

- Backend: Java 17 + Spring Boot 3 + Spring Security + JWT + JPA/Hibernate
- Base de datos: PostgreSQL
- Frontend: Angular 17/18 standalone components
- Reportes: PDF con OpenPDF y Excel con Apache POI
- Seguridad: contraseñas con BCrypt, JWT y control de roles
- Notificaciones reales: SMTP para correo y Twilio para WhatsApp y SMS

## Módulos incluidos

1. Autenticación y roles: administrador, analista y consulta.
2. Inventario de activos del colegio.
3. Monitoreo de eventos simulados.
4. Motor de detección y correlación MITRE ATT&CK.
5. Alertas automáticas por riesgo.
6. Gestión de incidentes.
7. Dashboard con indicadores.
8. Reportes PDF y Excel.
9. Registro de intentos fallidos de autenticación.
10. Recomendaciones preventivas por técnica MITRE.
11. **Notificaciones reales** por correo, WhatsApp y SMS.
12. **Ingreso de LOGS del colegio** para convertir registros en eventos de seguridad.
13. **Chatbot del Administrador TI** para explicar alertas altas o críticas y apoyar la respuesta preventiva.

## Credenciales iniciales

El sistema crea usuarios de prueba si la tabla está vacía:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@colegio.edu.pe | Admin123* |
| Analista | analista@colegio.edu.pe | Analista123* |
| Consulta/Director | director@colegio.edu.pe | Director123* |

## Ejecución rápida local

### 1. Levantar PostgreSQL con Docker

```bash
docker compose up -d postgres
```

### 2. Configurar notificaciones reales (opcional pero recomendado)

En `backend/.env.example` tienes todas las variables. Cópialas a tu entorno o al `application.yml`.

#### Correo real con Gmail

```env
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=tu_correo@gmail.com
MAIL_PASSWORD=tu_app_password
NOTIFY_EMAIL_ENABLED=true
NOTIFY_EMAIL_FROM=tu_correo@gmail.com
NOTIFY_DEFAULT_EMAIL=admin@colegio.edu.pe
```

> Usa una **contraseña de aplicación** de Gmail, no tu contraseña normal.

#### WhatsApp real con Twilio

```env
NOTIFY_WHATSAPP_ENABLED=true
NOTIFY_DEFAULT_WHATSAPP=whatsapp:+51999999999
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

> En modo pruebas puedes usar el **Twilio WhatsApp Sandbox**.

#### SMS real con Twilio

```env
NOTIFY_SMS_ENABLED=true
NOTIFY_DEFAULT_SMS=+51999999999
TWILIO_SMS_FROM=+15017122661
```

> Para SMS necesitas un número Twilio SMS. En una cuenta Trial, el número destino debe estar verificado en Twilio.

### 3. Ejecutar backend

```bash
cd backend
mvn spring-boot:run
```

API disponible en:

```txt
http://localhost:8080/api
```

### 4. Ejecutar frontend

```bash
cd frontend
npm install
npm start
```

Frontend disponible en:

```txt
http://localhost:4200
```

## Endpoints principales

| Módulo | Endpoint |
|---|---|
| Login | `POST /api/auth/login` |
| Registro | `POST /api/auth/register` |
| Dashboard | `GET /api/dashboard` |
| Activos | `GET/POST/PUT/DELETE /api/assets` |
| Eventos | `GET/POST /api/events` |
| Alertas | `GET /api/alerts` |
| Incidentes | `GET/POST/PUT /api/incidents` |
| MITRE | `GET /api/mitre/techniques` |
| Notificaciones | `GET /api/notifications` |
| LOGS del colegio | `GET/POST /api/logs` |
| Chatbot TI | `GET/POST /api/chatbot` |
| Notificación manual | `POST /api/notifications/manual` |
| Reporte PDF | `GET /api/reports/incidents.pdf` |
| Reporte Excel | `GET /api/reports/incidents.xlsx` |
| Intentos fallidos | `GET /api/auth-logs` |

## Cómo probar las notificaciones

1. Entra al frontend en `http://localhost:4200/notifications`.
2. Configura el canal: `Correo`, `WhatsApp`, `SMS` o `Interna`.
3. Ingresa el destinatario.
   - Correo: `admin@colegio.edu.pe`
   - WhatsApp: `whatsapp:+51999999999`
   - SMS: `+51999999999`
4. Pulsa **Enviar alerta de prueba**.
5. Si las credenciales están bien configuradas, el mensaje llegará realmente al correo, WhatsApp o SMS.
6. Además, cuando el sistema detecte una alerta `HIGH` o `CRITICAL`, enviará notificaciones automáticas en los canales habilitados.

## Nota académica

La aplicación está preparada como prototipo académico y usa datos simulados. No procesa datos reales de estudiantes, docentes o padres de familia.


## Versión configurada para WhatsApp y SMS

Esta versión deja WhatsApp habilitado y SMS configurable en `application.yml`. Debes pegar localmente tu `Account SID`, `Auth Token`, número de WhatsApp, y si usas SMS, tu número Twilio SMS. Revisa `CONFIGURAR_WHATSAPP_CORREO_SMS.txt`.

No compartas el `Auth Token` en capturas ni por chat.


## Módulo nuevo: LOGS + Chatbot TI

Se agregó una ventana nueva en el menú lateral llamada **LOGS + Chatbot**.

Ruta frontend:

```txt
http://localhost:4200/logs-chatbot
```

Funcionamiento:

```txt
LOG del colegio
→ PostgreSQL
→ clasificación por severidad
→ relación MITRE ATT&CK
→ alerta HIGH o CRITICAL
→ notificación automática al Administrador TI por WhatsApp, correo o SMS
→ explicación en el chatbot
```

Este módulo permite pegar LOGS de firewall, intranet, servidor académico, sistema de notas o autenticación. Cada línea se almacena como LOG original y se transforma en evento de seguridad para prevenir posibles filtraciones de datos.

## Nueva mejora: notificación inmediata desde Eventos de Seguridad

En la pantalla **Eventos de Seguridad** se agregó una sección llamada **Notificación preventiva inmediata**. Esta permite seleccionar el canal y destinatario de la alerta al momento de registrar el evento.

Flujo:

```txt
Registrar evento
→ evaluar severidad y reglas MITRE
→ si es HIGH o CRITICAL
→ enviar alerta al destinatario colocado
→ guardar historial en Notificaciones
→ mostrar conversación en Chat de Alertas
```

Formatos:

```txt
WhatsApp: whatsapp:+51999999999
SMS: +51999999999
Correo: admin@colegio.edu.pe
```

La pestaña **Notificaciones** se usa como historial técnico de envíos y la pestaña **Chat de Alertas** se usa como vista tipo conversación para verificar el mensaje enviado.

## Cambio final: Notificaciones como auditoría

La pestaña **Notificaciones** fue ajustada para funcionar como historial y auditoría de alertas enviadas automáticamente. El envío principal se realiza desde **Eventos de Seguridad** al registrar un evento HIGH o CRITICAL, o desde **LOGS + Chatbot** al procesar logs del colegio.

Flujo final:

```txt
Eventos / LOGS
→ clasificación del riesgo
→ alerta HIGH o CRITICAL
→ envío automático al Administrador TI
→ registro en Notificaciones
→ visualización tipo conversación en Chat de Alertas
```

La ventana Notificaciones permite verificar destinatario, canal, estado de entrega, estado de lectura, evento asociado y trazabilidad del mensaje.


## Innovación de tesis: Índice Preventivo de Filtración Escolar

Se agregó el módulo **Riesgo Preventivo Escolar**, que calcula un puntaje IPFE de 0 a 100 para priorizar eventos con mayor probabilidad de convertirse en filtración de datos. Considera severidad, criticidad del activo, sensibilidad del dato, técnica MITRE ATT&CK y frecuencia del evento.

Ruta frontend: `http://localhost:4200/riesgo-preventivo`

Endpoint backend: `GET /api/preventive-risk/summary`


## SMS con Twilio

El proyecto incluye envío de alertas por SMS desde **Eventos de Seguridad** usando el canal `SMS`.
Para activarlo, configura tus credenciales en:

`backend/src/main/resources/application.yml`

También se agregó el archivo de guía:

`CONFIGURAR_SMS_TWILIO_BACKEND.txt`

Flujo de prueba:

1. Iniciar backend y frontend.
2. Entrar como Administrador TI.
3. Ir a **Eventos de Seguridad**.
4. Elegir canal **SMS**.
5. Colocar destinatario con formato `+519XXXXXXXX`.
6. Marcar **Enviar automáticamente**.
7. Guardar evento y revisar **Notificaciones**.
