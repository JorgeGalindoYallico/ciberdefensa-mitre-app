# Pruebas rápidas de API

## Login

```http
POST http://localhost:8080/api/auth/login
Content-Type: application/json

{
  "email": "admin@colegio.edu.pe",
  "password": "Admin123*"
}
```

Copiar el token y usarlo como:

```http
Authorization: Bearer TOKEN_AQUI
```

## Crear evento que genera alerta MITRE

```http
POST http://localhost:8080/api/events
Authorization: Bearer TOKEN_AQUI
Content-Type: application/json

{
  "source": "Firewall perimetral",
  "username": "usuario.demo",
  "eventType": "NETWORK",
  "description": "Transferencia inusual a servicio externo no autorizado desde servidor académico",
  "severity": "HIGH",
  "assetId": 1,
  "rawPayload": "{\"bytes_out\":850000000}"
}
```

## Consultar alertas

```http
GET http://localhost:8080/api/alerts
Authorization: Bearer TOKEN_AQUI
```

## Generar reporte

```http
GET http://localhost:8080/api/reports/incidents.xlsx
Authorization: Bearer TOKEN_AQUI
```
