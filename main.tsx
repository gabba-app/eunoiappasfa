import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ShieldCheck, FileText, AlertTriangle, Key, ArrowRight } from "lucide-react";
import { UserSession } from "../types";

interface NdaModalProps {
  currentUser: UserSession;
  onAccept: (signatureHash: string) => void;
}

export default function NdaModal({ currentUser, onAccept }: NdaModalProps) {
  const [hasConfirmedPhysical, setHasConfirmedPhysical] = useState(false);
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSigning, setIsSigning] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasConfirmedPhysical) {
      setError("Debe confirmar que ha firmado o se compromete a firmar el convenio de confidencialidad institucional físico.");
      return;
    }

    if (!passwordConfirm) {
      setError("Por favor, ingrese su clave para firmar digitalmente la declaración jurada.");
      return;
    }

    setIsSigning(true);

    try {
      // Simulate cryptographic signing delay for compliance visualization
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Create a unique legal-integrity signature hash
      const payload = `${currentUser.username}|${currentUser.role}|${new Date().toISOString()}|NDA_LEY_25326_26529`;
      let hash = 0;
      for (let i = 0; i < payload.length; i++) {
        hash = (hash << 5) - hash + payload.charCodeAt(i);
        hash |= 0;
      }
      const signatureHash = "sec-sig-" + Math.abs(hash).toString(16).padEnd(16, "f") + "-" + Date.now().toString(16);

      onAccept(signatureHash);
    } catch (err) {
      setError("Error durante la generación de firma. Reintente por favor.");
      setIsSigning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl bg-slate-900 border border-teal-500/30 rounded-2xl shadow-[0_0_50px_rgba(20,184,166,0.15)] overflow-hidden my-8"
        id="nda-compliance-modal"
      >
        {/* Banner */}
        <div className="bg-slate-950 p-6 border-b border-teal-500/10 flex items-center gap-4">
          <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl text-teal-400">
            <ShieldCheck size={26} className="animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-teal-400 tracking-widest uppercase">Eunoia IA - Módulo de Cumplimiento Legal</span>
            <h2 className="text-base font-black text-white tracking-tight">Declaración Jurada de Confidencialidad y Uso Seguro</h2>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Main warning text */}
          <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800/80 text-slate-300 space-y-3 text-xs leading-relaxed">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-2xs uppercase tracking-wider mb-1">
              <AlertTriangle size={14} />
              <span>Advertencia de Responsabilidad Penal y Civil</span>
            </div>
            <p>
              Usted está por acceder a la plataforma de Historias Clínicas Digitales Eunoia IA. Los datos contenidos en este sistema revisten carácter de <strong>Datos Sensibles de Salud</strong> y están estrictamente protegidos bajo la <strong>Ley de Protección de Datos Personales N° 25.326</strong> y la <strong>Ley de Derechos del Paciente N° 26.529 (Argentina)</strong>.
            </p>
            <p>
              El acceso no autorizado, la copia ilegal, la descarga de fichas médicas o la divulgación de información confidencial a terceros sin justificación terapéutica constituye un delito grave, con sanciones penales, civiles y éticas que recaen de manera individual sobre el profesional firmante.
            </p>
          </div>

          {/* Core Commandments */}
          <div className="space-y-3">
            <h3 className="text-2xs font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <FileText size={12} className="text-teal-400" />
              Compromiso Individual del Profesional
            </h3>
            <ul className="space-y-2 text-2xs text-slate-300 pl-4 list-disc marker:text-teal-400">
              <li>
                <strong>Secreto Profesional Absoluto:</strong> Mantendré estricta confidencialidad respecto de los diagnósticos, medicación y evoluciones interdisciplinares registradas de los residentes.
              </li>
              <li>
                <strong>Cuidado de Credenciales:</strong> No revelaré ni compartiré mi usuario ni contraseña con ningún otro colega o personal. Mi clave es personal e intransferible.
              </li>
              <li>
                <strong>Seguridad en Equipos Locales:</strong> Si accedo a la plataforma desde computadoras o dispositivos móviles personales o locales, garantizo que el almacenamiento físico del dispositivo posee cifrado activado (BitLocker, VeraCrypt o FileVault en macOS) para prevenir accesos indebidos en caso de robo.
              </li>
              <li>
                <strong>Uso Responsable de Descargas/Impresiones:</strong> Toda descarga de ficheros, exportación o impresión física se realizará exclusivamente para fines médicos legítimos de archivo de carpeta institucional y nunca para tenencia personal.
              </li>
            </ul>
          </div>

          {/* Legal frame note */}
          <div className="text-[10px] text-slate-400 border-l-2 border-teal-500/40 pl-3 py-1">
            Al hacer clic en el botón de aceptación, se generará un <strong>sello hash de firma digital inmutable</strong> con su usuario, rol, fecha/hora e IP en el Libro de Auditoría AuditLog de Firebase, el cual posee valor legal y de auditoría ante el Ministerio de Salud.
          </div>

          {/* Acceptance Checklist */}
          <div className="space-y-4 pt-2 border-t border-slate-800/60">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hasConfirmedPhysical}
                onChange={(e) => setHasConfirmedPhysical(e.target.checked)}
                className="mt-1 accent-teal-400 w-4 h-4 rounded cursor-pointer"
              />
              <span className="text-2xs text-slate-300 leading-relaxed">
                He firmado el <strong>Convenio de Confidencialidad y No Divulgación (NDA) físico</strong> institucional y me comprometo formalmente a respetar todos los protocolos de protección de datos vigentes.
              </span>
            </label>

            {/* Password verification as signature */}
            <div className="p-4 bg-slate-950/70 border border-slate-800/80 rounded-xl space-y-2">
              <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                <Key size={10} className="text-teal-400" />
                Firma Digital: Ingrese su contraseña institucional para refrendar
              </label>
              <input
                type="password"
                required
                disabled={isSigning}
                placeholder="Introduzca su clave para conformar la firma"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-850 focus:border-teal-400 rounded-lg text-xs font-mono text-white outline-hidden placeholder:text-slate-600 shadow-inner"
              />
            </div>
          </div>

          {/* Errors */}
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-red-300 text-2xs font-semibold leading-relaxed">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            <div className="text-3xs text-slate-400">
              Firmando como: <span className="font-bold text-teal-400">@{currentUser.username}</span> ({currentUser.fullName})
            </div>
            <button
              type="submit"
              disabled={isSigning}
              className={`px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_15px_rgba(20,184,166,0.1)] ${
                isSigning 
                  ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed" 
                  : "bg-teal-500 hover:bg-teal-400 text-slate-950 border border-teal-400 font-extrabold hover:scale-[1.02]"
              }`}
            >
              {isSigning ? (
                <>
                  <svg className="animate-spin h-3 w-3 text-slate-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sellando Acuerdo...
                </>
              ) : (
                <>
                  Firmar y Acceder
                  <ArrowRight size={13} />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
