{
  "entities": {
    "ClinicalUser": {
      "title": "ClinicalUser",
      "description": "Profesional o Administrador registrado en el sistema",
      "type": "object",
      "properties": {
        "username": { "type": "string", "description": "Nombre de usuario único, en minúsculas" },
        "password": { "type": "string", "description": "Hash SHA-256 de la contraseña del profesional" },
        "fullName": { "type": "string", "description": "Nombre completo" },
        "specialty": { "type": "string", "description": "Especialidad médica o de gestión del usuario" },
        "role": { "type": "string", "enum": ["terapeuta", "admin"] },
        "active": { "type": "boolean" }
      },
      "required": ["username", "fullName", "specialty", "role", "active"]
    },
    "Resident": {
      "title": "Resident",
      "description": "Residente internado o paciente clínico en legajo digital",
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string" },
        "surname": { "type": "string" },
        "dni": { "type": "string" },
        "birthDate": { "type": "string", "format": "date" },
        "diagnostic": { "type": "string" },
        "active": { "type": "boolean" },
        "clinicalHistory": { "type": "object" },
        "medications": { "type": "array" },
        "diseases": { "type": "array" },
        "allowedUsernames": { "type": "array" },
        "allowedSpecialties": { "type": "array" }
      },
      "required": ["id", "name", "surname", "active"]
    },
    "EvolutionReport": {
      "title": "EvolutionReport",
      "description": "Informe de evolución clínica registrado por profesionales",
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "residentId": { "type": "string" },
        "residentName": { "type": "string" },
        "residentSurname": { "type": "string" },
        "period": { "type": "string" },
        "date": { "type": "string", "format": "date" },
        "professionalName": { "type": "string" },
        "professionalSpecialty": { "type": "string" },
        "observations": { "type": "string" },
        "attachments": { "type": "array" },
        "printedStatus": { "type": "string", "enum": ["pending", "printed"] },
        "createdAt": { "type": "string", "format": "date-time" },
        "signatureHash": { "type": "string" },
        "signedBy": { "type": "string" },
        "signedAt": { "type": "string", "format": "date-time" },
        "category": { "type": "string", "enum": ["evolucion", "consentimiento", "indicaciones", "enfermeria", "quirurgico", "dietaria", "vacunacion", "estudios"] }
      },
      "required": ["id", "residentId", "residentName", "residentSurname", "date", "professionalName", "professionalSpecialty", "observations", "printedStatus", "createdAt"]
    },
    "AuditLog": {
      "title": "AuditLog",
      "description": "Registro de auditoría inmutable de transacciones",
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "timestamp": { "type": "string", "format": "date-time" },
        "username": { "type": "string" },
        "userFullName": { "type": "string" },
        "userRole": { "type": "string" },
        "action": { "type": "string" },
        "details": { "type": "string" },
        "entityId": { "type": "string" },
        "entityType": { "type": "string", "enum": ["resident", "report", "user", "fhir", "system"] },
        "ipAddress": { "type": "string" },
        "integrityHash": { "type": "string" }
      },
      "required": ["id", "timestamp", "username", "userFullName", "userRole", "action", "details", "ipAddress", "integrityHash"]
    }
  },
  "firestore": {
    "users/{username}": {
      "schema": "ClinicalUser",
      "description": "Legajo de acceso clínico cifrado para profesionales"
    },
    "residents/{residentId}": {
      "schema": "Resident",
      "description": "Legajos clínicos digitales individuales de los pacientes"
    },
    "reports/{reportId}": {
      "schema": "EvolutionReport",
      "description": "Evoluciones clínicas registradas cronológicamente"
    },
    "audit_logs/{logId}": {
      "schema": "AuditLog",
      "description": "Historial de auditoría inmutable obligatorio bajo Ley de Protección de Datos Personales"
    }
  }
}
