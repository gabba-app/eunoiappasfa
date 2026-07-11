import React, { useState } from "react";
import { ClinicalUser, UserSession } from "../types";
import { SPECIALTIES } from "../mockData";
import { 
  Users, UserPlus, Shield, CheckCircle, XCircle, Trash2, Key, Award, UserCheck
} from "lucide-react";

interface UserManagementProps {
  users: ClinicalUser[];
  onAddUser: (user: ClinicalUser) => void;
  onToggleUserActive: (username: string) => void;
  onDeleteUser: (username: string) => void;
  currentUser?: UserSession | null;
  onUpdateUserPassword?: (username: string, newPass: string) => void;
}

export default function UserManagement({ 
  users, 
  onAddUser, 
  onToggleUserActive, 
  onDeleteUser,
  currentUser,
  onUpdateUserPassword
}: UserManagementProps) {
  const [newFullName, setNewFullName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newSpecialty, setNewSpecialty] = useState(SPECIALTIES[0]);
  const [newRole, setNewRole] = useState<"terapeuta" | "admin">("terapeuta");
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // States for administrator self password reset
  const [selfNewPassword, setSelfNewPassword] = useState("");
  const [selfConfirmPassword, setSelfConfirmPassword] = useState("");
  const [selfError, setSelfError] = useState<string | null>(null);
  const [selfSuccess, setSelfSuccess] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const usernameClean = newUsername.trim().toLowerCase();
    if (!newFullName.trim() || !usernameClean || !newPassword) {
      setError("Todos los campos con (*) son requeridos.");
      return;
    }

    // Check if username already exists
    if (users.some(u => u.username.toLowerCase() === usernameClean)) {
      setError(`El nombre de usuario '${usernameClean}' ya existe en el sistema.`);
      return;
    }

    const newUser: ClinicalUser = {
      username: usernameClean,
      password: newPassword,
      fullName: newFullName.trim(),
      specialty: newRole === "admin" ? "Administración" : newSpecialty,
      role: newRole,
      active: true
    };

    onAddUser(newUser);
    setSuccess(`Usuario '${usernameClean}' habilitado exitosamente para ingresar desde su casa.`);
    
    // Clear fields
    setNewFullName("");
    setNewUsername("");
    setNewPassword("");
    setNewSpecialty(SPECIALTIES[0]);
    setNewRole("terapeuta");

    setTimeout(() => setSuccess(null), 4000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="user-management-root">
      
      {/* Left Col: Form to enable new user */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800/80 shadow-md">
          <h3 className="font-bold text-white text-sm mb-4 flex items-center gap-2">
            <UserPlus className="text-cyan-400" size={18} />
            Habilitar Nuevo Profesional / Emisor
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-2.5 bg-red-950/40 text-red-400 border border-red-500/20 rounded-lg text-2xs font-bold">
                {error}
              </div>
            )}
            {success && (
              <div className="p-2.5 bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 rounded-lg text-2xs font-bold">
                {success}
              </div>
            )}

            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Nombre Completo *</label>
              <input
                type="text"
                required
                placeholder="Ej. Lic. Valeria Díaz"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Rol de Acceso</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as "terapeuta" | "admin")}
                  className="w-full px-2 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950 text-white focus:outline-hidden focus:border-cyan-400"
                >
                  <option value="terapeuta">Terapeuta</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Especialidad</label>
                <select
                  value={newSpecialty}
                  disabled={newRole === "admin"}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  className="w-full px-2 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950 text-white focus:outline-hidden focus:border-cyan-400 disabled:opacity-40"
                >
                  {SPECIALTIES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Nombre de Usuario * (Minúsculas)</label>
              <input
                type="text"
                required
                placeholder="Ej. vdiaz"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
              />
            </div>

            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Contraseña de Ingreso *</label>
              <input
                type="text"
                required
                placeholder="Ej. concordia2026"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md"
            >
              Habilitar e Invitar a Eunoia
            </button>
          </form>
        </div>

        {/* Change administrator password form */}
        {currentUser && (
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800/80 shadow-md">
            <h3 className="font-bold text-white text-sm mb-4 flex items-center gap-2">
              <Key className="text-cyan-400" size={18} />
              Cambiar mi Contraseña de Administrador
            </h3>

            <form 
              onSubmit={(e) => {
                e.preventDefault();
                setSelfError(null);
                setSelfSuccess(null);

                if (!selfNewPassword || !selfConfirmPassword) {
                  setSelfError("Complete todos los campos.");
                  return;
                }

                if (selfNewPassword !== selfConfirmPassword) {
                  setSelfError("La nueva contraseña y su confirmación no coinciden.");
                  return;
                }

                if (onUpdateUserPassword) {
                  onUpdateUserPassword(currentUser.username, selfNewPassword);
                  setSelfSuccess("Su contraseña de administrador ha sido cambiada exitosamente en la base de datos de Eunoia.");
                  setSelfNewPassword("");
                  setSelfConfirmPassword("");
                }
              }} 
              className="space-y-4"
            >
              {selfError && (
                <div className="p-2.5 bg-red-950/40 text-red-400 border border-red-500/20 rounded-lg text-2xs font-bold">
                  {selfError}
                </div>
              )}
              {selfSuccess && (
                <div className="p-2.5 bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 rounded-lg text-2xs font-bold">
                  {selfSuccess}
                </div>
              )}

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Nombre de Usuario Actual</label>
                <input
                  type="text"
                  disabled
                  value={currentUser.username}
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/40 text-slate-500 font-bold focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Nueva Contraseña de Administrador *</label>
                <input
                  type="password"
                  required
                  placeholder="Ej. miClaveSecreta2026"
                  value={selfNewPassword}
                  onChange={(e) => setSelfNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Confirmar Nueva Contraseña *</label>
                <input
                  type="password"
                  required
                  placeholder="Repita la contraseña"
                  value={selfConfirmPassword}
                  onChange={(e) => setSelfConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-650"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-slate-950 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-900/20 hover:text-cyan-350 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Actualizar Mi Contraseña
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Right Col: Interactive table of registered users */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800/80 shadow-md">
          <h3 className="font-bold text-white text-sm mb-4 flex items-center gap-2">
            <Users className="text-cyan-400" size={18} />
            Profesionales y Accesos Habilitados ({users.length})
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-300 divide-y divide-slate-800">
              <thead>
                <tr className="text-3xs text-slate-500 uppercase font-bold tracking-wide">
                  <th className="py-2.5 px-2">Nombre / Especialidad</th>
                  <th className="py-2.5 px-2">Credenciales (U/P)</th>
                  <th className="py-2.5 px-2">Rol</th>
                  <th className="py-2.5 px-2 text-center">Estado</th>
                  <th className="py-2.5 px-2 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850/60">
                {users.map((u) => (
                  <tr key={u.username} className="hover:bg-slate-950/40">
                    <td className="py-3 px-2">
                      <p className="font-bold text-slate-100">{u.fullName}</p>
                      <p className="text-3xs text-slate-500">{u.specialty}</p>
                    </td>
                    <td className="py-3 px-2 font-mono text-3xs">
                      <p><strong className="text-cyan-400">U:</strong> {u.username}</p>
                      <p><strong className="text-cyan-400">P:</strong> {u.password || "••••••••"}</p>
                    </td>
                    <td className="py-3 px-2">
                      <span className={`text-4xs font-bold uppercase px-1.5 py-0.5 rounded ${
                        u.role === "admin" 
                          ? "bg-purple-950 text-purple-400 border border-purple-500/20" 
                          : "bg-cyan-950 text-cyan-400 border border-cyan-500/20"
                      }`}>
                        {u.role === "admin" ? "Admin" : "Evolucionador"}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => onToggleUserActive(u.username)}
                        className={`text-4xs font-bold px-2.5 py-0.5 rounded-full cursor-pointer transition-all ${
                          u.active 
                            ? "bg-emerald-600 text-white hover:bg-emerald-500" 
                            : "bg-red-600 text-white hover:bg-red-500"
                        }`}
                        title={u.active ? "Haga clic para deshabilitar" : "Haga clic para habilitar"}
                      >
                        {u.active ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                    <td className="py-3 px-2 text-center">
                      {u.username !== "admin" ? (
                        <button
                          onClick={() => onDeleteUser(u.username)}
                          className="text-slate-500 hover:text-red-400 hover:bg-slate-950 transition-all p-1.5 rounded-lg cursor-pointer"
                          title="Eliminar acceso definitivamente"
                        >
                          <Trash2 size={13} />
                        </button>
                      ) : (
                        <span className="text-3xs text-slate-600 italic">Fijo</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 p-3 bg-cyan-950/30 border border-cyan-500/20 rounded-lg text-3xs text-cyan-300 leading-relaxed">
            <strong>Acceso Remoto desde el Hogar:</strong> Cada profesional puede abrir la plataforma de Eunoia en su celular o computadora, ingresar su respectivo usuario y contraseña y cargar sus informes. El sistema guardará el registro y lo sincronizará de inmediato.
          </div>
        </div>
      </div>

    </div>
  );
}
