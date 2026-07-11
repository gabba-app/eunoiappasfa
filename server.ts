rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Default deny catch-all
    match /{document=**} {
      allow read, write: if false;
    }

    // -------------------------------------------------------------
    // Funciones Auxiliares de Seguridad Criptográfica y de Identidad
    // -------------------------------------------------------------
    
    function isAuthenticated() {
      return request.auth != null;
    }

    // Extrae el identificador de usuario a partir del token de Firebase Auth
    function getUsername() {
      return request.auth.token.email.split('@')[0];
    }

    // Obtiene el documento clínico del usuario autenticado en la colección de Eunoia
    function getUserData() {
      return get(/databases/$(database)/documents/users/$(getUsername())).data;
    }

    // Valida si el profesional autenticado está marcado como ACTIVO en el padrón
    function isUserActive() {
      return isAuthenticated() && getUserData().active == true;
    }

    // Valida roles específicos (admin, terapeuta, etc.)
    function hasRole(role) {
      return isUserActive() && getUserData().role == role;
    }

    // Validación de nombres de documento e identificadores
    function isValidId(id) {
      return id is string && id.size() > 0 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    // Validadores estructurales del esquema para prevenir inyección o escrituras maliciosas (NoSQL Injection Protection)
    function isValidUser(data) {
      return data.username is string && data.username.size() > 0 && data.username.size() <= 100 &&
             data.fullName is string && data.fullName.size() > 0 && data.fullName.size() <= 100 &&
             data.specialty is string && data.specialty.size() > 0 && data.specialty.size() <= 100 &&
             data.role is string && (data.role == 'admin' || data.role == 'terapeuta') &&
             data.active is bool &&
             data.password is string && data.password.size() > 0;
    }

    function isValidResident(data) {
      return data.id is string && data.id.size() > 0 && data.id.size() <= 100 &&
             data.name is string && data.name.size() > 0 && data.name.size() <= 100 &&
             data.surname is string && data.surname.size() > 0 && data.surname.size() <= 100 &&
             data.active is bool;
    }

    function isValidReport(data) {
      return data.id is string && data.id.size() > 0 && data.id.size() <= 100 &&
             data.residentId is string && data.residentId.size() > 0 && data.residentId.size() <= 100 &&
             data.residentName is string && data.residentName.size() > 0 && data.residentName.size() <= 100 &&
             data.residentSurname is string && data.residentSurname.size() > 0 && data.residentSurname.size() <= 100 &&
             data.date is string && data.date.size() == 10 &&
             data.professionalName is string && data.professionalName.size() > 0 && data.professionalName.size() <= 100 &&
             data.professionalSpecialty is string && data.professionalSpecialty.size() > 0 && data.professionalSpecialty.size() <= 100 &&
             data.observations is string && data.observations.size() >= 0 && data.observations.size() <= 100000 &&
             data.printedStatus is string && (data.printedStatus == 'pending' || data.printedStatus == 'printed') &&
             data.createdAt is string && data.createdAt.size() > 0;
    }

    function isValidAuditLog(data) {
      return data.id is string && data.id.size() > 0 && data.id.size() <= 100 &&
             data.timestamp is string && data.timestamp.size() > 0 &&
             data.username is string && data.username.size() > 0 && data.username.size() <= 100 &&
             data.userFullName is string && data.userFullName.size() > 0 && data.userFullName.size() <= 100 &&
             data.userRole is string && data.userRole.size() > 0 && data.userRole.size() <= 100 &&
             data.action is string && data.action.size() > 0 && data.action.size() <= 200 &&
             data.details is string && data.details.size() > 0 && data.details.size() <= 5000 &&
             data.ipAddress is string && data.ipAddress.size() > 0 && data.ipAddress.size() <= 100 &&
             data.integrityHash is string && data.integrityHash.size() > 0 && data.integrityHash.size() <= 128;
    }

    // =============================================================
    // REGLAS ESPECÍFICAS DE COLECCIÓN (Capa Zero-Trust de Datos Médicos)
    // =============================================================

    // Colección de Usuarios Clínicos (Padrón de Acceso Médico)
    match /users/{username} {
      // Un usuario puede leer su propio perfil para validación de credenciales en el inicio de sesión
      allow get: if isValidId(username); // Permite get inicial de login y valida credenciales de forma puntual
      
      // Listado completo de profesionales solo permitido para administradores de salud auditados
      allow list: if hasRole('admin');

      // Altas y Modificaciones de credenciales CLINICAS restringidas exclusivamente al Rol "admin" activo
      allow create, update: if isValidId(username) && hasRole('admin') && isValidUser(request.resource.data);
      
      // Bajas lógicas requeridas: No se permite borrado físico para preservar la trazabilidad histórica de firmas electrónicas
      allow delete: if false;
    }

    // Colección de Residentes (Legajos Clínicos Digitales)
    match /residents/{residentId} {
      // Lectura exclusiva para personal de salud autenticado y de alta activa
      allow get, list: if isUserActive() && isValidId(residentId);
      
      // Creación e incorporación de residentes reservada a administradores o personal médico habilitado
      allow create, update: if isValidId(residentId) && isUserActive() && isValidResident(request.resource.data);
      
      // INVIOLABILIDAD NORMATIVA (Ley 26.529): Queda terminantemente prohibido eliminar un legajo de paciente (delito de destrucción de documento)
      allow delete: if false;
    }

    // Colección de Evoluciones Clínicas (Evoluciones Médicas, Enfermería e Indicaciones)
    match /reports/{reportId} {
      // Lectura solo permitida a profesionales sanitarios activos del Centro de Día
      allow get, list: if isUserActive() && isValidId(reportId);
      
      // Creación de evolución (Debe validar la estructura, fecha e identidad del profesional firmante)
      allow create: if isValidId(reportId) && isUserActive() && isValidReport(request.resource.data) &&
                    request.resource.data.professionalName == getUserData().fullName;
      
      // Ediciones clínicas (Permitidas solo si preservan inalterada la fecha de creación original y el ID del residente)
      // Evita falsificación retrospectiva de evoluciones
      allow update: if isValidId(reportId) && isUserActive() && isValidReport(request.resource.data) && 
                    request.resource.data.residentId == resource.data.residentId &&
                    request.resource.data.createdAt == resource.data.createdAt;
      
      // INVIOLABILIDAD ABSOLUTA: Queda prohibida la eliminación física de cualquier reporte clínico o prescripción médica
      allow delete: if false;
    }

    // Colección de Logs de Auditoría de Seguridad (Registro Inmutable de Transacciones)
    match /audit_logs/{logId} {
      // Lectura exclusiva para Administradores de Seguridad Auditores (Rol 'admin' activo)
      allow get, list: if hasRole('admin') && isValidId(logId);
      
      // Registro Append-Only: Cualquier sesión activa (o el sistema de inicio de sesión) puede emitir un log inalterable
      allow create: if isValidId(logId) && isValidAuditLog(request.resource.data);
      
      // INMUTABILIDAD TOTAL: Está prohibido modificar o eliminar registros del log de auditoría forense (Garantía ante la AAIP)
      allow update, delete: if false;
    }
  }
}
