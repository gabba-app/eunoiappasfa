import React, { useState, useEffect } from "react";
import { Resident, EvolutionReport, ResidentMedication, ResidentDisease, UserSession, ClinicalUser } from "../types";
import { 
  FolderOpen, Folder, Search, User, FileText, Calendar, Printer, 
  CheckCircle2, Edit2, Clock, HelpCircle, ChevronRight, ChevronDown,
  Trash2, Plus, Save, X, Activity, ShieldAlert, Lock, ArrowLeft,
  Heart, Shield, Pill, Brain, BookOpen
} from "lucide-react";

export const CATEGORY_LABELS: Record<string, { label: string; style: string }> = {
  evolucion: { label: "Evolución Interdisciplinaria", style: "bg-blue-950/60 text-blue-400 border-blue-500/30" },
  consentimiento: { label: "Consentimiento Informado (Art. 7 Ley 26.529)", style: "bg-purple-950/60 text-purple-400 border-purple-500/30" },
  indicaciones: { label: "Hoja de Indicaciones Médicas", style: "bg-amber-950/60 text-amber-400 border-amber-500/30" },
  enfermeria: { label: "Planilla de Enfermería", style: "bg-pink-950/60 text-pink-400 border-pink-500/30" },
  quirurgico: { label: "Protocolo Quirúrgico", style: "bg-red-950/60 text-red-400 border-red-500/30" },
  dietaria: { label: "Prescripción Dietaria", style: "bg-emerald-950/60 text-emerald-400 border-emerald-500/30" },
  vacunacion: { label: "Certificado de Vacunación", style: "bg-teal-950/60 text-teal-400 border-teal-500/30" },
  estudios: { label: "Estudios y Prácticas (Realizadas, Rechazadas o Abandonadas)", style: "bg-indigo-950/60 text-indigo-400 border-indigo-500/30" }
};

// Official clinical registers for autocompletion
const PREDICTIVE_MEDICATIONS = [
  "Sertralina (Antidepresivo ISRS)",
  "Clonazepam (Ansiolítico Benzodiacepina)",
  "Risperidona (Antipsicótico Atípico)",
  "Quetiapina (Antipsicótico Atípico)",
  "Carbonato de Litio (Estabilizador del Ánimo)",
  "Ácido Valproico / Valproato (Estabilizador / Anticonvulsivo)",
  "Fluoxetina (Antidepresivo ISRS)",
  "Escitalopram (Antidepresivo ISRS)",
  "Alprazolam (Ansiolítico Benzodiacepina)",
  "Diazepam (Ansiolítico / Relajante)",
  "Lorazepam (Ansiolítico Benzodiacepina)",
  "Olanzapina (Antipsicótico Atípico)",
  "Haloperidol (Antipsicótico Típico)",
  "Aripiprazol (Antipsicótico Atípico)",
  "Clozapina (Antipsicótico Atípico)",
  "Lamotrigina (Estabilizador del Ánimo)",
  "Carbamazepina (Anticonvulsivo / Estabilizador)",
  "Biperideno (Anticolinérgico)",
  "Pregabalina (Modulador del dolor / Ansiolítico)",
  "Gabapentina (Anticonvulsivo)",
  "Levodopa + Carbidopa (Antiparkinsoniano)"
];

const PREDICTIVE_DIAGNOSES = [
  { code: "F20.0", name: "Esquizofrenia paranoide" },
  { code: "F31.9", name: "Trastorno afectivo bipolar, no especificado" },
  { code: "F32.9", name: "Episodio depresivo, no especificado" },
  { code: "F41.1", name: "Trastorno de ansiedad generalizada" },
  { code: "F84.0", name: "Autismo infantil (TGD)" },
  { code: "F84.5", name: "Síndrome de Asperger" },
  { code: "F70.9", name: "Retraso mental leve" },
  { code: "F71.9", name: "Retraso mental moderado" },
  { code: "F72.9", name: "Retraso mental grave" },
  { code: "F03.9", name: "Demencia no especificada" },
  { code: "G40.9", name: "Episodio / Epilepsia, no especificada" },
  { code: "G30.9", name: "Enfermedad de Alzheimer, no especificada" },
  { code: "F50.9", name: "Trastorno de la conducta alimentaria, no especificado" },
  { code: "F90.0", name: "Trastorno por déficit de atención e hiperactividad (TDAH)" },
  { code: "F60.3", name: "Trastorno límite de la personalidad (TLP)" }
];

interface StudentFolderProps {
  students: Resident[]; // Mapped to residents internally
  reports: EvolutionReport[];
  onAddStudent: (resident: Resident) => void;
  onEditInitiated: (report: EvolutionReport) => void;
  onDeleteReport?: (reportId: string) => void;
  onUpdateResident?: (resident: Resident) => void;
  currentUser?: UserSession;
  onAddAuditLog?: (newLogData: any) => Promise<void>;
  clinicalUsers?: ClinicalUser[];
}

export default function StudentFolder({ 
  students: residents, 
  reports,
  onAddStudent: onAddResident,
  onEditInitiated,
  onDeleteReport,
  onUpdateResident,
  currentUser,
  onAddAuditLog,
  clinicalUsers = []
}: StudentFolderProps) {
  const hasResidentAccess = (resident: Resident) => {
    if (!currentUser) return false;
    if (currentUser.role === "admin") return true;
    
    const usernames = resident.allowedUsernames || [];
    const specialties = resident.allowedSpecialties || [];
    
    const hasUsernameRestriction = usernames.length > 0 && !usernames.includes("all");
    const hasSpecialtyRestriction = specialties.length > 0 && !specialties.includes("all");
    
    if (!hasUsernameRestriction && !hasSpecialtyRestriction) {
      return true;
    }
    
    let allowedByUsername = true;
    if (hasUsernameRestriction) {
      allowedByUsername = usernames.includes(currentUser.username);
    }
    
    let allowedBySpecialty = true;
    if (hasSpecialtyRestriction && currentUser.specialty) {
      allowedBySpecialty = specialties.includes(currentUser.specialty);
    }
    
    return allowedByUsername && allowedBySpecialty;
  };

  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(() => {
    const accessible = residents.filter(r => {
      if (!currentUser) return false;
      if (currentUser.role === "admin") return true;
      const usernames = r.allowedUsernames || [];
      const specialties = r.allowedSpecialties || [];
      const hasU = usernames.length > 0 && !usernames.includes("all");
      const hasS = specialties.length > 0 && !specialties.includes("all");
      if (!hasU && !hasS) return true;
      return (!hasU || usernames.includes(currentUser.username)) && (!hasS || (currentUser.specialty && specialties.includes(currentUser.specialty)));
    });
    return accessible[0]?.id || null;
  });
  const [residentSearch, setResidentSearch] = useState("");
  const [filterSpecialty, setFilterSpecialty] = useState("all");
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");

  // Tab mode for the active resident folder (null displays the section menu dashboard)
  const [folderTab, setFolderTab] = useState<"evoluciones" | "historial" | "medicacion" | "enfermedades" | "accesos" | null>(null);

  // View modes: standard individual folder vs global interdisciplinar search engine
  const [viewMode, setViewMode] = useState<"by_resident" | "global_search">("by_resident");

  // Global search & filter engine states
  const [globalSearch, setGlobalSearch] = useState("");
  const [globalSpecialist, setGlobalSpecialist] = useState("");
  const [globalSpecialty, setGlobalSpecialty] = useState("all");
  const [globalPeriod, setGlobalPeriod] = useState("all");
  const [globalCategory, setGlobalCategory] = useState("all");
  const [globalTerm, setGlobalTerm] = useState("");
  const [globalDate, setGlobalDate] = useState("");
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);

  // Folder grouping options (default: Group by month period)
  const [groupingMode, setGroupingMode] = useState<"period" | "date" | "category">("period");
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  
  // State for single-report high-fidelity printout
  const [printSingleReport, setPrintSingleReport] = useState<EvolutionReport | null>(null);

  // States for clinical history (Anamnesis) editing
  const [isEditingHistorial, setIsEditingHistorial] = useState(false);
  const [editedHistorial, setEditedHistorial] = useState<any>({});

  // States for adding a new medication
  const [newMedName, setNewMedName] = useState("");
  const [newMedDose, setNewMedDose] = useState("");
  const [newMedFreq, setNewMedFreq] = useState("");
  const [newMedProf, setNewMedProf] = useState("");
  const [newMedStart, setNewMedStart] = useState("");
  const [medSearchFocus, setMedSearchFocus] = useState(false);

  // States for adding a new disease
  const [newDiagCode, setNewDiagCode] = useState("");
  const [newDiagName, setNewDiagName] = useState("");
  const [newDiagSeverity, setNewDiagSeverity] = useState<"leve" | "moderado" | "grave">("moderado");
  const [newDiagDate, setNewDiagDate] = useState("");
  const [newDiagNotes, setNewDiagNotes] = useState("");
  const [diagSearchFocus, setDiagSearchFocus] = useState(false);

  // Sync editedHistorial and tabs when selectedResidentId changes
  useEffect(() => {
    if (activeResident) {
      setEditedHistorial(activeResident.clinicalHistory || {});
    }
    setFolderTab(null);
    setIsEditingHistorial(false);
  }, [selectedResidentId]);

  // Active resident and their reports
  const activeResident = residents.find(r => r.id === selectedResidentId);
  const residentReports = reports
    .filter(r => r.residentId === selectedResidentId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Dynamic resident resolution for high-fidelity individual printing
  const activeResidentForPrint = printSingleReport 
    ? (residents.find(r => r.id === printSingleReport.residentId) || activeResident)
    : activeResident;

  // Specialties and periods present in active resident's reports for filters
  const residentSpecialties = Array.from(new Set(residentReports.map(r => r.professionalSpecialty)));
  const residentPeriods = Array.from(new Set(residentReports.map(r => r.period)));

  // Specialties and periods for ALL reports (Global Search)
  const allSpecialties = Array.from(new Set(reports.map(r => r.professionalSpecialty))).filter(Boolean);
  const allPeriods = Array.from(new Set(reports.map(r => r.period))).filter(Boolean);

  // Filtered reports (Standard view)
  const filteredReports = residentReports.filter(r => {
    const matchSpecialty = filterSpecialty === "all" || r.professionalSpecialty === filterSpecialty;
    const matchPeriod = filterPeriod === "all" || r.period === filterPeriod;
    const matchCategory = filterCategory === "all" || (r.category || "evolucion") === filterCategory;
    return matchSpecialty && matchPeriod && matchCategory;
  });

  // Filtered reports (Global search engine)
  const filteredGlobalReports = reports.filter(report => {
    const resident = residents.find(r => r.id === report.residentId);
    if (!resident || !hasResidentAccess(resident)) return false;
    const rName = `${resident.name} ${resident.surname}`.toLowerCase();
    const rDni = resident.dni || "";
    
    // Match patient name/DNI
    const matchPatient = !globalSearch || rName.includes(globalSearch.toLowerCase()) || rDni.replace(/\./g, "").includes(globalSearch.replace(/\./g, ""));
    
    // Match specialist name
    const matchSpecialist = !globalSpecialist || report.professionalName.toLowerCase().includes(globalSpecialist.toLowerCase());
    
    // Match specialty
    const matchSpecialty = globalSpecialty === "all" || report.professionalSpecialty === globalSpecialty;
    
    // Match period
    const matchPeriod = globalPeriod === "all" || report.period === globalPeriod;
    
    // Match exact date
    const matchDate = !globalDate || report.date === globalDate;
    
    // Match specific clinical term in observations
    const matchTerm = !globalTerm || report.observations.toLowerCase().includes(globalTerm.toLowerCase());
    
    // Match category
    const matchCategory = globalCategory === "all" || (report.category || "evolucion") === globalCategory;
    
    return matchPatient && matchSpecialist && matchSpecialty && matchPeriod && matchDate && matchTerm && matchCategory;
  });

  // Group filtered reports according to selected mode (period vs exact registry date vs clinical category)
  const groupedReports: Record<string, EvolutionReport[]> = {};
  filteredReports.forEach(report => {
    const key = groupingMode === "category" 
      ? (report.category || "evolucion") 
      : groupingMode === "period" 
        ? (report.period || "Sin Período") 
        : (report.date || "Sin Fecha");
    if (!groupedReports[key]) {
      groupedReports[key] = [];
    }
    groupedReports[key].push(report);
  });

  // Trigger browser print for the resident folder
  const handlePrintFolder = () => {
    if (onAddAuditLog && currentUser && activeResident) {
      onAddAuditLog({
        username: currentUser.username,
        userFullName: currentUser.fullName,
        userRole: currentUser.role,
        action: "Exportación / Impresión de Carpeta",
        details: `Se exportó/imprimió el legajo clínico completo del residente ${activeResident.surname}, ${activeResident.name} (DNI ${activeResident.dni}).`,
        entityId: activeResident.id,
        entityType: "resident",
        ipAddress: "Nube Eunoia Secure Gateway (Consola Local)"
      });
    }
    setPrintSingleReport(null); // Ensure we print the whole folder
    setTimeout(() => {
      window.print();
    }, 50);
  };

  // Trigger browser print for a single high-fidelity planilla
  const handlePrintSingle = (report: EvolutionReport) => {
    if (onAddAuditLog && currentUser) {
      onAddAuditLog({
        username: currentUser.username,
        userFullName: currentUser.fullName,
        userRole: currentUser.role,
        action: "Impresión de Registro Individual",
        details: `Se imprimió la evolución clínica ID: ${report.id} redactada por el profesional ${report.professionalName} (${report.professionalSpecialty}) para el paciente ${report.residentSurname}.`,
        entityId: report.id,
        entityType: "report",
        ipAddress: "Nube Eunoia Secure Gateway (Consola Local)"
      });
    }
    setPrintSingleReport(report);
    setTimeout(() => {
      window.print();
      // Reset back to folder mode after print dialog opens
      setTimeout(() => {
        setPrintSingleReport(null);
      }, 800);
    }, 50);
  };

  const toggleFolder = (key: string) => {
    setOpenFolders(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const filteredResidentsList = residents
    .filter(hasResidentAccess)
    .filter(r => 
      `${r.name} ${r.surname}`.toLowerCase().includes(residentSearch.toLowerCase()) ||
      (r.dni && r.dni.replace(/\./g, "").includes(residentSearch.replace(/\./g, "")))
    );

  return (
    <div className="space-y-6 animate-fade-in" id="student-folder-root">
      
      {/* 0. Top View Mode Switcher Selector */}
      <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden" id="folder-mode-selector-bar">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-950/50 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
            <FolderOpen size={18} className="animate-pulse" />
          </div>
          <div>
            <h3 className="font-extrabold text-xs text-white tracking-tight">Eje de Archivo Clínico Digital</h3>
            <p className="text-[10px] text-slate-400 font-medium">Historiales médicos y evoluciones interdisciplinarias de residentes</p>
          </div>
        </div>
        
        <div className="flex bg-slate-950/85 p-1 rounded-xl border border-slate-800/90 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setViewMode("by_resident")}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-3xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              viewMode === "by_resident"
                ? "bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-black shadow-[0_0_10px_rgba(34,211,238,0.12)]"
                : "text-slate-400 hover:text-slate-200 border border-transparent"
            }`}
          >
            📂 Legajos por Paciente
          </button>
          <button
            type="button"
            onClick={() => setViewMode("global_search")}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-3xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              viewMode === "global_search"
                ? "bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-black shadow-[0_0_10px_rgba(34,211,238,0.12)]"
                : "text-slate-400 hover:text-slate-200 border border-transparent"
            }`}
          >
            🔍 Buscador Global Interdisciplinario
          </button>
        </div>
      </div>

      {viewMode === "by_resident" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="student-folder-by-resident-view">
      
      {/* 1. Left Resident Selector */}
      <div className="lg:col-span-4 space-y-4" id="student-list-container">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800/80 shadow-md">
          <h3 className="font-bold text-white text-sm mb-3 flex items-center gap-2">
            <FolderOpen className="text-cyan-400" size={18} />
            Legajos de Residentes
          </h3>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-500" size={14} />
            <input
              type="text"
              placeholder="Buscar por nombre, apellido o DNI..."
              value={residentSearch}
              onChange={(e) => setResidentSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
            />
          </div>

          <div className="space-y-1.5 mt-4 max-h-[450px] overflow-y-auto pr-1">
            {filteredResidentsList.map((r) => {
              const isActive = r.id === selectedResidentId;
              const count = reports.filter(rep => rep.residentId === r.id).length;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setSelectedResidentId(r.id);
                    setFilterSpecialty("all");
                    setFilterPeriod("all");
                    setOpenFolders({}); // Reset open folders on resident switch
                  }}
                  className={`w-full text-left p-3 rounded-lg text-xs transition-all flex items-center justify-between border cursor-pointer ${
                    isActive 
                      ? "bg-cyan-950/40 text-cyan-400 border-cyan-500/40 font-bold shadow-[0_0_8px_rgba(34,211,238,0.06)]" 
                      : "bg-slate-950/20 text-slate-300 hover:bg-slate-950/50 border-slate-850"
                  }`}
                >
                  <div className="space-y-0.5 truncate mr-2">
                    <p className={`font-bold ${isActive ? "text-cyan-300" : "text-slate-200"}`}>{r.name} {r.surname}</p>
                    <p className="text-3xs text-slate-500 truncate">{r.diagnostic || "Sin historial clínico"}</p>
                  </div>
                  <span className={`text-3xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    isActive ? "bg-cyan-950 text-cyan-400 border border-cyan-500/30" : "bg-slate-800 text-slate-400"
                  }`}>
                    {count} inf.
                  </span>
                </button>
              );
            })}
            {filteredResidentsList.length === 0 && (
              <p className="text-center text-xs text-slate-500 py-6">No se encontraron residentes.</p>
            )}
          </div>
        </div>
      </div>
      
      {/* 2. Right Resident Consolidated Folder */}
      <div className="lg:col-span-8 space-y-5" id="student-content-container">
        {activeResident ? (
          <>
            {/* Resident Cover Card */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4" id="student-cover-card">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-slate-950 font-black flex items-center justify-center text-base shadow-sm shrink-0">
                  {activeResident.name[0]}{activeResident.surname[0]}
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">{activeResident.name} {activeResident.surname}</h2>
                  <p className="text-xs text-cyan-450 font-bold">{activeResident.diagnostic || "Sin historial clínico especificado"}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-3xs text-slate-500">
                    {activeResident.dni && <span><strong>DNI:</strong> {activeResident.dni}</span>}
                    {activeResident.birthDate && (
                      <span><strong>Nacimiento:</strong> {activeResident.birthDate} ({
                        new Date().getFullYear() - new Date(activeResident.birthDate).getFullYear()
                      } años)</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-stretch sm:self-auto">
                <button
                  onClick={handlePrintFolder}
                  className="w-full sm:w-auto px-3.5 py-2 border border-cyan-500/30 bg-slate-950/60 hover:bg-slate-950 text-cyan-400 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_0_8px_rgba(34,211,238,0.08)] transition-all cursor-pointer"
                  id="print-folder-btn"
                >
                  <Printer size={14} />
                  Imprimir Legajo
                </button>
              </div>
            </div>

            {/* Clinical Folder Sections Index vs Active Section Folder View */}
            {(() => {
              const sectionsList = [
                {
                  id: "evolucion",
                  title: "Evoluciones Interdisciplinarias",
                  description: "Evoluciones continuas registradas cronológicamente por el personal interdisciplinar.",
                  icon: <FileText className="text-blue-400" size={24} />,
                  count: residentReports.filter(r => (r.category || "evolucion") === "evolucion").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("evolucion");
                  },
                  bgGrad: "from-blue-950/40 to-slate-900",
                  textColor: "text-blue-400",
                  borderColor: "border-blue-900/30 hover:border-blue-500/40"
                },
                {
                  id: "consentimiento",
                  title: "Consentimientos Informados",
                  description: "Declaraciones juradas y autorizaciones firmadas según el Art. 7 de la Ley 26.529.",
                  icon: <CheckCircle2 className="text-purple-400" size={24} />,
                  count: residentReports.filter(r => r.category === "consentimiento").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("consentimiento");
                  },
                  bgGrad: "from-purple-950/40 to-slate-900",
                  textColor: "text-purple-400",
                  borderColor: "border-purple-900/30 hover:border-purple-500/40"
                },
                {
                  id: "indicaciones",
                  title: "Indicaciones Médicas",
                  description: "Hojas de prescripciones oficiales, dosificación de fármacos y pautas clínicas.",
                  icon: <Activity className="text-amber-400" size={24} />,
                  count: residentReports.filter(r => r.category === "indicaciones").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("indicaciones");
                  },
                  bgGrad: "from-amber-950/40 to-slate-900",
                  textColor: "text-amber-400",
                  borderColor: "border-amber-900/30 hover:border-amber-500/40"
                },
                {
                  id: "enfermeria",
                  title: "Planillas de Enfermería",
                  description: "Registro de control diario de signos vitales, administración de dosis y alertas.",
                  icon: <Heart className="text-pink-400" size={24} />,
                  count: residentReports.filter(r => r.category === "enfermeria").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("enfermeria");
                  },
                  bgGrad: "from-pink-950/40 to-slate-900",
                  textColor: "text-pink-400",
                  borderColor: "border-pink-900/30 hover:border-pink-500/40"
                },
                {
                  id: "quirurgico",
                  title: "Protocolos Quirúrgicos",
                  description: "Informes formalizados de cirugías menores/mayores o intervenciones especiales.",
                  icon: <Shield className="text-red-400" size={24} />,
                  count: residentReports.filter(r => r.category === "quirurgico").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("quirurgico");
                  },
                  bgGrad: "from-red-950/40 to-slate-900",
                  textColor: "text-red-400",
                  borderColor: "border-red-900/30 hover:border-red-500/40"
                },
                {
                  id: "dietaria",
                  title: "Prescripciones Dietarias",
                  description: "Planes nutricionales específicos, dietas terapéuticas e hidratación.",
                  icon: <FileText className="text-emerald-400" size={24} />,
                  count: residentReports.filter(r => r.category === "dietaria").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("dietaria");
                  },
                  bgGrad: "from-emerald-950/40 to-slate-900",
                  textColor: "text-emerald-400",
                  borderColor: "border-emerald-900/30 hover:border-emerald-500/40"
                },
                {
                  id: "vacunacion",
                  title: "Certificados de Vacunación",
                  description: "Inmunizaciones aplicadas, esquema completo de vacunas y refuerzos oficiales.",
                  icon: <ShieldAlert className="text-teal-400" size={24} />,
                  count: residentReports.filter(r => r.category === "vacunacion").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("vacunacion");
                  },
                  bgGrad: "from-teal-950/40 to-slate-900",
                  textColor: "text-teal-400",
                  borderColor: "border-teal-900/30 hover:border-teal-500/40"
                },
                {
                  id: "estudios",
                  title: "Estudios y Prácticas",
                  description: "Estudios ordenados, incluyendo prácticas realizadas, rechazadas o abandonadas.",
                  icon: <FolderOpen className="text-indigo-400" size={24} />,
                  count: residentReports.filter(r => r.category === "estudios").length,
                  action: () => {
                    setFolderTab("evoluciones");
                    setFilterCategory("estudios");
                  },
                  bgGrad: "from-indigo-950/40 to-slate-900",
                  textColor: "text-indigo-400",
                  borderColor: "border-indigo-900/30 hover:border-indigo-500/40"
                },
                {
                  id: "historial",
                  title: "Anamnesis / Historial Clínico",
                  description: "Ficha clínica de admisión, antecedentes familiares, clínicos y anamnesis inicial.",
                  icon: <BookOpen className="text-cyan-400" size={24} />,
                  count: Object.keys(activeResident.clinicalHistory || {}).length > 0 ? 1 : 0,
                  action: () => {
                    setFolderTab("historial");
                  },
                  bgGrad: "from-cyan-950/40 to-slate-900",
                  textColor: "text-cyan-400",
                  borderColor: "border-cyan-900/30 hover:border-cyan-500/40"
                },
                {
                  id: "medicacion",
                  title: "Prescripción de Medicación",
                  description: "Tratamiento farmacológico activo, dosis, horarios y stock de fármacos.",
                  icon: <Pill className="text-amber-400" size={24} />,
                  count: activeResident.medications?.filter(m => m.status === "activo").length || 0,
                  action: () => {
                    setFolderTab("medicacion");
                  },
                  bgGrad: "from-amber-950/40 to-slate-900",
                  textColor: "text-amber-400",
                  borderColor: "border-amber-900/30 hover:border-amber-500/40"
                },
                {
                  id: "enfermedades",
                  title: "Diagnósticos Médicos CIE-10",
                  description: "Diagnósticos codificados bajo el estándar internacional oficial CIE-10.",
                  icon: <Brain className="text-sky-400" size={24} />,
                  count: activeResident.diseases?.length || 0,
                  action: () => {
                    setFolderTab("enfermedades");
                  },
                  bgGrad: "from-sky-950/40 to-slate-900",
                  textColor: "text-sky-400",
                  borderColor: "border-sky-900/30 hover:border-sky-500/40"
                }
              ];

              if (currentUser?.role === "admin") {
                sectionsList.push({
                  id: "accesos",
                  title: "Seguridad y Control de Accesos",
                  description: "Autorizaciones del legajo para profesionales y bitácora de auditorías.",
                  icon: <Lock className="text-emerald-400" size={24} />,
                  count: (activeResident.allowedUsernames?.length || 0) + (activeResident.allowedSpecialties?.length || 0),
                  action: () => {
                    setFolderTab("accesos");
                  },
                  bgGrad: "from-emerald-950/40 to-slate-900",
                  textColor: "text-emerald-400",
                  borderColor: "border-emerald-900/30 hover:border-emerald-500/40"
                });
              }

              if (folderTab === null) {
                return (
                  <div className="space-y-4 animate-fade-in print:hidden" id="folder-sections-dashboard">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-slate-800/80">
                      <span className="text-4xs bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">Módulos Clínicos</span>
                      <p className="text-3xs text-slate-400 font-medium">Seleccione una sección o carpeta del legajo de {activeResident.name} para consultar su contenido:</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {sectionsList.map((sec) => (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={sec.action}
                          className={`text-left p-4 rounded-xl border ${sec.borderColor} bg-gradient-to-br ${sec.bgGrad} hover:bg-slate-950/80 transition-all group relative cursor-pointer flex flex-col justify-between h-40 shadow-sm`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="p-2.5 bg-slate-950/60 rounded-xl border border-slate-800/80 group-hover:border-cyan-500/20 transition-all">
                                {sec.icon}
                              </div>
                              {sec.count !== undefined && (
                                <span className="text-3xs bg-slate-950/85 text-slate-300 font-bold px-2 py-0.5 rounded-full border border-slate-800/80">
                                  {sec.count} {sec.count === 1 ? "reg." : "regs."}
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-white text-xs group-hover:text-cyan-400 transition-colors pt-1 leading-snug">{sec.title}</h4>
                            <p className="text-4xs text-slate-400 leading-relaxed line-clamp-2">{sec.description}</p>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-cyan-400/85 font-black uppercase tracking-wider group-hover:text-cyan-300 pt-2 transition-all">
                            <span>Abrir Carpeta</span>
                            <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/50 p-3 rounded-xl border border-slate-850 print:hidden mb-1" id="folder-breadcrumb-header">
                  <button
                    type="button"
                    onClick={() => setFolderTab(null)}
                    className="px-3.5 py-1.5 bg-slate-950 hover:bg-slate-900 border border-slate-850 text-cyan-400 rounded-lg text-3xs font-black flex items-center gap-1.5 uppercase tracking-wider transition-all cursor-pointer self-start sm:self-auto"
                  >
                    <ArrowLeft size={12} />
                    ◀ Volver a las Secciones de {activeResident.name}
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-4xs text-slate-400 uppercase font-bold tracking-wider">Sección:</span>
                    <span className="text-3xs bg-cyan-950 text-cyan-400 border border-cyan-500/20 font-black px-3 py-1 rounded-full uppercase tracking-wider">
                      {folderTab === "historial" && "📋 Anamnesis / Historial"}
                      {folderTab === "medicacion" && "💊 Prescripción de Medicación"}
                      {folderTab === "enfermedades" && "🧠 Diagnósticos CIE-10"}
                      {folderTab === "accesos" && "🔒 Seguridad / Accesos"}
                      {folderTab === "evoluciones" && `${CATEGORY_LABELS[filterCategory]?.label || "Evolución"}`}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* TAB 1: EVOLUTION REPORTS (EXISTING LOGIC) */}
            {folderTab === "evoluciones" && (
              <div className="space-y-4 animate-fade-in" id="individual-reports-container">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1.5 border-b border-slate-800">
                  <h3 className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                    <FileText className="text-cyan-400" size={16} />
                    Informes Clínicos de Evolución ({filteredReports.length})
                  </h3>
                  
                  {/* Specialty / Period / Category Filter Controls */}
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="text-3xs bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1 focus:outline-hidden font-bold"
                    >
                      <option value="all">Todas las Secciones</option>
                      <option value="evolucion">Evolución Interdisciplinaria</option>
                      <option value="consentimiento">Consentimiento Informado (Art. 7 Ley 26529)</option>
                      <option value="indicaciones">Hoja de Indicaciones Médicas</option>
                      <option value="enfermeria">Planilla de Enfermería</option>
                      <option value="quirurgico">Protocolo Quirúrgico</option>
                      <option value="dietaria">Prescripción Dietaria</option>
                      <option value="vacunacion">Certificado de Vacunación</option>
                      <option value="estudios">Estudios y Prácticas (Realizadas, Rechazadas o Abandonadas)</option>
                    </select>

                    <select
                      value={filterSpecialty}
                      onChange={(e) => setFilterSpecialty(e.target.value)}
                      className="text-3xs bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1 focus:outline-hidden font-medium"
                    >
                      <option value="all">Todas las Especialidades</option>
                      {residentSpecialties.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>

                    <select
                      value={filterPeriod}
                      onChange={(e) => setFilterPeriod(e.target.value)}
                      className="text-3xs bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1 focus:outline-hidden font-medium"
                    >
                      <option value="all">Todos los Períodos</option>
                      {residentPeriods.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Grouping Selection (Monthly folders or exact date folders) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-850" id="grouping-selector">
                  <span className="text-3xs font-bold text-slate-400 uppercase tracking-wider">Organizar legajo clínico en carpetas por:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setGroupingMode("period")}
                      className={`px-3 py-1 rounded-lg text-3xs font-bold transition-all border cursor-pointer ${
                        groupingMode === "period"
                          ? "bg-cyan-950 text-cyan-400 border-cyan-500/30"
                          : "bg-transparent text-slate-400 border-transparent hover:bg-slate-800/40 hover:text-slate-300"
                      }`}
                    >
                      📂 Período Mensual
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroupingMode("date")}
                      className={`px-3 py-1 rounded-lg text-3xs font-bold transition-all border cursor-pointer ${
                        groupingMode === "date"
                          ? "bg-cyan-950 text-cyan-400 border-cyan-500/30"
                          : "bg-transparent text-slate-400 border-transparent hover:bg-slate-800/40 hover:text-slate-300"
                      }`}
                    >
                      📅 Fecha de Registro
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroupingMode("category")}
                      className={`px-3 py-1 rounded-lg text-3xs font-bold transition-all border cursor-pointer ${
                        groupingMode === "category"
                          ? "bg-cyan-950 text-cyan-400 border-cyan-500/30"
                          : "bg-transparent text-slate-400 border-transparent hover:bg-slate-800/40 hover:text-slate-300"
                      }`}
                    >
                      🗃️ Sección / Categoría H.C.
                    </button>
                  </div>
                </div>

                {/* Collapsible Folders Area */}
                <div className="space-y-3.5">
                  {Object.entries(groupedReports).map(([folderKey, folderReports]) => {
                    const isOpen = !!openFolders[folderKey];
                    return (
                      <div key={folderKey} className="space-y-3 border-b border-slate-900/40 pb-2">
                        
                        {/* Folder Box Header */}
                        <div
                          onClick={() => toggleFolder(folderKey)}
                          className="period-folder-card bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between cursor-pointer transition-all hover:bg-slate-950 select-none shadow-sm"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-cyan-950 text-cyan-400 flex items-center justify-center shrink-0">
                              {isOpen ? <FolderOpen size={20} /> : <Folder size={20} className="opacity-75" />}
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5 capitalize">
                                {groupingMode === "period" 
                                  ? "Carpeta Período:" 
                                  : groupingMode === "date" 
                                    ? "Carpeta Fecha:" 
                                    : "Carpeta Sección:"}{" "}
                                <span className="text-cyan-400 font-extrabold">
                                  {groupingMode === "category" 
                                    ? (CATEGORY_LABELS[folderKey]?.label || "Evolución Interdisciplinaria") 
                                    : folderKey}
                                </span>
                              </h4>
                              <p className="text-3xs text-slate-500 mt-0.5">
                                {folderReports.length} {folderReports.length === 1 ? "evolución cargada" : "evoluciones cargadas"} de terapeutas
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                              isOpen ? "bg-slate-950 text-slate-400 border-slate-800" : "bg-cyan-950 text-cyan-400 border-cyan-500/20 animate-pulse"
                            }`}>
                              {isOpen ? "Hacer clic para cerrar" : "Hacer clic para ver informes"}
                            </span>
                            {isOpen ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
                          </div>
                        </div>

                        {/* Folder Content */}
                        {isOpen && (
                          <div className="pl-3 sm:pl-5 border-l-2 border-cyan-500/30 space-y-4 py-1.5 animate-fade-in">
                            {folderReports.map((report) => (
                              <div key={report.id} className="report-card-inner bg-slate-900 border border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4 flex flex-col relative group">
                                
                                {/* Report Header */}
                                <div className="flex items-start justify-between border-b border-slate-850 pb-3 flex-wrap gap-2">
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-bold text-white text-xs">{report.professionalName}</span>
                                      <span className="text-3xs bg-cyan-950 text-cyan-400 border border-cyan-500/20 font-bold px-2 py-0.5 rounded-full">
                                        {report.professionalSpecialty}
                                      </span>
                                      <span className={`text-3xs px-2.5 py-0.5 rounded-full border font-bold flex items-center gap-1 ${
                                        CATEGORY_LABELS[report.category || "evolucion"]?.style || "bg-blue-950/60 text-blue-400 border-blue-500/30"
                                      }`}>
                                        💼 {CATEGORY_LABELS[report.category || "evolucion"]?.label || "Evolución Interdisciplinaria"}
                                      </span>
                                    </div>
                                    <p className="text-3xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
                                      <Calendar size={11} className="text-cyan-500" />
                                      Registrado el {report.date} • Período: <strong>{report.period}</strong>
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-2 flex-wrap">
                                    <button
                                      onClick={() => onEditInitiated(report)}
                                      className="text-3xs text-cyan-400 bg-cyan-950/40 border border-cyan-500/30 hover:bg-cyan-900/40 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
                                      title="Modificar observaciones o datos de esta ficha"
                                    >
                                      <Edit2 size={10} />
                                      Modificar
                                    </button>

                                    <button
                                      onClick={() => {
                                        if (window.confirm("¿Está seguro de que desea eliminar permanentemente este informe de evolución? Esta acción no se puede deshacer de forma local ni en la nube.")) {
                                          onDeleteReport && onDeleteReport(report.id);
                                        }
                                      }}
                                      className="text-3xs text-red-400 bg-red-955/40 border border-red-500/30 hover:bg-red-900/40 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
                                      title="Eliminar este informe de evolución permanentemente"
                                    >
                                      <Trash2 size={10} />
                                      Eliminar
                                    </button>

                                    <button
                                      onClick={() => handlePrintSingle(report)}
                                      className="text-3xs text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 hover:bg-emerald-900/40 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
                                      title="Imprimir esta ficha de evolución individual como planilla formal"
                                    >
                                      <Printer size={10} />
                                      Imprimir Ficha
                                    </button>

                                    {report.printedStatus === "printed" ? (
                                      <span className="text-3xs text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                                        <CheckCircle2 size={11} /> Impreso en Secretaría
                                      </span>
                                    ) : (
                                      <span className="text-3xs text-amber-400 bg-amber-950/40 border border-amber-500/20 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                                        <Clock size={11} /> En Cola de Imprenta
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Diagnóstico Codificado Interoperable (CIE-10 / SNOMED-CT) */}
                                {report.codifiedDiagnosis && (
                                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-teal-500/25 space-y-2.5 mb-3">
                                    <div className="flex items-center justify-between border-b border-slate-800/40 pb-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <Shield size={13} className="text-teal-400" />
                                        <span className="text-[10px] font-black text-teal-400 uppercase tracking-widest">Diagnóstico Codificado de Interoperabilidad</span>
                                      </div>
                                      <div className="flex items-center gap-1.5 text-[9px] font-bold">
                                        <span className={`px-2 py-0.5 rounded-sm uppercase ${
                                          report.codifiedDiagnosis.clinicalStatus === "active" ? "bg-emerald-950 text-emerald-400 border border-emerald-500/20" :
                                          report.codifiedDiagnosis.clinicalStatus === "resolved" ? "bg-blue-950 text-blue-400 border border-blue-500/20" :
                                          "bg-amber-950 text-amber-400 border border-amber-500/20"
                                        }`}>
                                          {report.codifiedDiagnosis.clinicalStatus === "active" ? "Activo (En curso)" :
                                           report.codifiedDiagnosis.clinicalStatus === "resolved" ? "Resuelto / Alta" :
                                           report.codifiedDiagnosis.clinicalStatus === "recurrence" ? "Recurrente" :
                                           report.codifiedDiagnosis.clinicalStatus === "relapse" ? "Recaída" : "Remisión"}
                                        </span>
                                        <span className="bg-slate-850 text-slate-300 border border-slate-800 px-2 py-0.5 rounded-sm uppercase">
                                          {report.codifiedDiagnosis.verificationStatus === "confirmed" ? "Confirmado" :
                                           report.codifiedDiagnosis.verificationStatus === "provisional" ? "Provisional" :
                                           report.codifiedDiagnosis.verificationStatus === "differential" ? "Diferencial" :
                                           report.codifiedDiagnosis.verificationStatus === "unconfirmed" ? "No Confirmado" : "Refutado"}
                                        </span>
                                      </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-2xs">
                                      <div className="flex items-start gap-2 bg-slate-900/50 p-2 rounded-lg border border-slate-850">
                                        <span className="bg-teal-950 text-teal-400 border border-teal-500/30 px-1.5 py-0.5 rounded text-[10px] font-mono font-black shrink-0 mt-0.5">
                                          {report.codifiedDiagnosis.cie10Code}
                                        </span>
                                        <div>
                                          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">CIE-10-AR Homologado</p>
                                          <p className="font-bold text-slate-300 leading-snug mt-0.5">{report.codifiedDiagnosis.cie10Text}</p>
                                        </div>
                                      </div>
                                      
                                      <div className="flex items-start gap-2 bg-slate-900/50 p-2 rounded-lg border border-slate-850">
                                        <span className="bg-cyan-950 text-cyan-400 border border-cyan-500/30 px-1.5 py-0.5 rounded text-[10px] font-mono font-black shrink-0 mt-0.5">
                                          {report.codifiedDiagnosis.snomedCode}
                                        </span>
                                        <div>
                                          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">SNOMED-CT Verificado</p>
                                          <p className="font-bold text-slate-300 leading-snug mt-0.5">{report.codifiedDiagnosis.snomedText}</p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Report Text Content */}
                                <div className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-line bg-slate-950/40 p-4 rounded-xl border border-slate-850">
                                  {report.observations}
                                </div>

                                {/* Report Attachments */}
                                {report.attachments && report.attachments.length > 0 && (
                                  <div className="pt-2 flex items-center gap-2 flex-wrap">
                                    <span className="text-3xs text-slate-500 font-bold uppercase tracking-wider">Anexos:</span>
                                    {report.attachments.map((file, idx) => (
                                      <div key={idx} className="flex items-center gap-1.5 bg-slate-950/50 px-2 py-1 rounded-lg text-3xs border border-slate-800 hover:border-cyan-500/30 transition-all cursor-pointer text-slate-300">
                                        <FileText size={12} className="text-cyan-400" />
                                        <span className="font-semibold max-w-[150px] truncate">{file.name}</span>
                                        <span className="text-[10px] text-slate-500 font-normal">({file.size})</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {filteredReports.length === 0 && (
                    <div className="bg-slate-950/20 rounded-xl p-8 text-center border border-dashed border-slate-800">
                      <HelpCircle className="mx-auto text-slate-600 mb-2" size={24} />
                      <p className="text-xs font-semibold text-slate-400">No hay informes cargados en este período o especialidad.</p>
                      <p className="text-3xs text-slate-500 mt-1">Los profesionales habilitados de Eunoia pueden registrar informes clínicos de manera segura.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: CLINICAL HISTORY / ANAMNESIS */}
            {folderTab === "historial" && (
              <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 shadow-md space-y-5 animate-fade-in" id="historial-tab-container">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-cyan-400"><FileText size={18} /></span>
                    <div>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">Ficha de Anamnesis e Historial Clínico</h3>
                      <p className="text-[10px] text-slate-500 font-medium">Antecedentes personales, familiares, alergias e información administrativa unificada</p>
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditingHistorial) {
                        // Save changes
                        if (onUpdateResident) {
                          onUpdateResident({
                            ...activeResident,
                            clinicalHistory: editedHistorial
                          });
                        }
                        setIsEditingHistorial(false);
                      } else {
                        // Enter edit mode
                        setEditedHistorial(activeResident.clinicalHistory || {});
                        setIsEditingHistorial(true);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-3xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isEditingHistorial 
                        ? "bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.2)]" 
                        : "bg-slate-950 border border-slate-800 text-slate-300 hover:text-white"
                    }`}
                  >
                    {isEditingHistorial ? (
                      <>
                        <Save size={12} />
                        Guardar Cambios
                      </>
                    ) : (
                      <>
                        <Edit2 size={12} />
                        Modificar Ficha
                      </>
                    )}
                  </button>
                </div>

                {isEditingHistorial ? (
                  /* EDITING FORM FOR CLINICAL PROFILE */
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Lugar de Nacimiento</label>
                        <input
                          type="text"
                          value={editedHistorial.birthPlace || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, birthPlace: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-medium"
                          placeholder="Ciudad, Provincia, País"
                        />
                      </div>
                      
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dirección de Residencia</label>
                        <input
                          type="text"
                          value={editedHistorial.address || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, address: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-medium"
                          placeholder="Calle, Número, Piso, Ciudad"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Teléfono de Contacto</label>
                        <input
                          type="text"
                          value={editedHistorial.phone || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, phone: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-mono"
                          placeholder="Ej: 345-4221133"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Grupo Sanguíneo</label>
                        <select
                          value={editedHistorial.bloodType || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, bloodType: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-bold"
                        >
                          <option value="">No Especificado</option>
                          <option value="A+">A Positivo (A+)</option>
                          <option value="A-">A Negativo (A-)</option>
                          <option value="B+">B Positivo (B+)</option>
                          <option value="B-">B Negativo (B-)</option>
                          <option value="AB+">AB Positivo (AB+)</option>
                          <option value="AB-">AB Negativo (AB-)</option>
                          <option value="O+">O Positivo (O+)</option>
                          <option value="O-">O Negativo (O-)</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contacto de Emergencia (Nombre Completo / Vínculo)</label>
                        <input
                          type="text"
                          value={editedHistorial.emergencyContactName || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, emergencyContactName: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-medium"
                          placeholder="Ej: Marta González (Madre)"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Teléfono de Emergencia</label>
                        <input
                          type="text"
                          value={editedHistorial.emergencyContactPhone || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, emergencyContactPhone: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-mono"
                          placeholder="Ej: 345-154992211"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Obra Social / Cobertura Médica</label>
                        <input
                          type="text"
                          value={editedHistorial.healthInsurance || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, healthInsurance: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-medium"
                          placeholder="Ej: IOSPER, PAMI, OSECAC"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Número de Afiliado</label>
                        <input
                          type="text"
                          value={editedHistorial.insuranceNumber || ""}
                          onChange={(e) => setEditedHistorial({ ...editedHistorial, insuranceNumber: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-mono"
                          placeholder="Ej: 302219488-02"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1">
                        <ShieldAlert size={12} /> Alergias Clínicas Conocidas
                      </label>
                      <input
                        type="text"
                        value={editedHistorial.allergies || ""}
                        onChange={(e) => setEditedHistorial({ ...editedHistorial, allergies: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-red-300 placeholder:text-red-900/60 focus:outline-hidden focus:border-red-500 text-xs font-bold"
                        placeholder="Especificar alergias a drogas o alimentos (Ej: Penicilina, Nueces, Polvo)"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Antecedentes Clínicos y Personales (Anamnesis)</label>
                      <textarea
                        value={editedHistorial.personalAntecedents || ""}
                        onChange={(e) => setEditedHistorial({ ...editedHistorial, personalAntecedents: e.target.value })}
                        rows={4}
                        className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs leading-relaxed font-sans"
                        placeholder="Ingrese la historia clínica resumida, fecha de inicio de síntomas, derivaciones y acontecimientos personales de relevancia..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Antecedentes Clínico-Familiares</label>
                      <textarea
                        value={editedHistorial.familyAntecedents || ""}
                        onChange={(e) => setEditedHistorial({ ...editedHistorial, familyAntecedents: e.target.value })}
                        rows={3}
                        className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs leading-relaxed font-sans"
                        placeholder="Ingrese diagnósticos psiquiátricos o de salud relevantes en la línea familiar biológica directa (madre, padre, abuelos, hermanos)..."
                      />
                    </div>

                    <div className="flex gap-3 justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingHistorial(false)}
                        className="px-4 py-2 bg-slate-950 border border-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg text-3xs font-extrabold uppercase transition-all"
                      >
                        Descartar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (onUpdateResident) {
                            onUpdateResident({
                              ...activeResident,
                              clinicalHistory: editedHistorial
                            });
                          }
                          setIsEditingHistorial(false);
                        }}
                        className="px-5 py-2 bg-cyan-950 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-900/40 rounded-lg text-3xs font-extrabold uppercase transition-all"
                      >
                        Guardar Cambios
                      </button>
                    </div>
                  </div>
                ) : (
                  /* HIGH-POLISHED CLINICAL RECORD GRID (VIEW MODE) */
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      
                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Lugar de Nacimiento</span>
                        <p className="text-xs font-semibold text-slate-200">{activeResident.clinicalHistory?.birthPlace || "Sin registrar"}</p>
                      </div>

                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1 col-span-1 md:col-span-2">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Dirección de Residencia</span>
                        <p className="text-xs font-semibold text-slate-200">{activeResident.clinicalHistory?.address || "Sin registrar"}</p>
                      </div>

                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Teléfono Principal</span>
                        <p className="text-xs font-bold font-mono text-cyan-400">{activeResident.clinicalHistory?.phone || "Sin registrar"}</p>
                      </div>

                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Grupo Sanguíneo</span>
                        <p className={`text-xs font-black font-mono ${activeResident.clinicalHistory?.bloodType ? "text-red-400" : "text-slate-400"}`}>
                          {activeResident.clinicalHistory?.bloodType || "Sin registrar"}
                        </p>
                      </div>

                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1">
                        <span className="text-[9px] font-bold text-red-500 uppercase tracking-widest block flex items-center gap-1">
                          <ShieldAlert size={10} /> Alergias Clínicas
                        </span>
                        <p className={`text-xs font-bold ${activeResident.clinicalHistory?.allergies ? "text-red-400 bg-red-955/20 px-2 py-0.5 rounded border border-red-500/20 inline-block" : "text-slate-400"}`}>
                          {activeResident.clinicalHistory?.allergies || "Ninguna conocida"}
                        </p>
                      </div>

                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1 col-span-1 md:col-span-2">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Contacto de Emergencia</span>
                        <p className="text-xs font-semibold text-slate-200">
                          {activeResident.clinicalHistory?.emergencyContactName || "Sin registrar"}
                        </p>
                      </div>

                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Teléfono Emergencia</span>
                        <p className="text-xs font-bold font-mono text-cyan-400">
                          {activeResident.clinicalHistory?.emergencyContactPhone || "Sin registrar"}
                        </p>
                      </div>

                      <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850/75 space-y-1 col-span-1 md:col-span-2">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Obra Social / Mutual</span>
                        <p className="text-xs font-bold text-slate-200">
                          {activeResident.clinicalHistory?.healthInsurance || "Sin registrar"}{" "}
                          {activeResident.clinicalHistory?.insuranceNumber && (
                            <span className="text-slate-500 font-normal font-mono"> (N° {activeResident.clinicalHistory.insuranceNumber})</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Personal background */}
                    <div className="bg-slate-950/30 p-4 rounded-xl border border-slate-850/75 space-y-2.5">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-850 pb-1.5 flex items-center gap-1.5">
                        <Activity size={12} className="text-cyan-400" />
                        Historia Médica y Antecedentes Personales
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-line">
                        {activeResident.clinicalHistory?.personalAntecedents || "No se han documentado antecedentes clínicos específicos aún en la ficha médica central del residente."}
                      </p>
                    </div>

                    {/* Family background */}
                    <div className="bg-slate-950/30 p-4 rounded-xl border border-slate-850/75 space-y-2.5">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-850 pb-1.5 flex items-center gap-1.5">
                        <User size={12} className="text-cyan-400" />
                        Historial Clínico de la Familia (Heredofamiliar)
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-line">
                        {activeResident.clinicalHistory?.familyAntecedents || "No se registran antecedentes psiquiátricos o de salud de relevancia en el entorno familiar directo."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PHARMACOLOGICAL SCHEME / MEDICATIONS */}
            {folderTab === "medicacion" && (
              <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 shadow-md space-y-6 animate-fade-in" id="medication-tab-container">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <span className="text-cyan-400"><Activity size={18} /></span>
                  <div>
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Esquema Farmacológico e Ingestas</h3>
                    <p className="text-[10px] text-slate-500 font-medium">Lista de medicamentos indicados, dosificación, profesional responsable e historial terapéutico</p>
                  </div>
                </div>

                {/* CURRENT MEDICATIONS CARDS LIST */}
                <div className="space-y-3.5">
                  {(activeResident.medications || []).length > 0 ? (
                    (activeResident.medications || []).map((med) => {
                      const isActive = med.status === "activo";
                      return (
                        <div 
                          key={med.id}
                          className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            isActive 
                              ? "bg-slate-950/60 border-cyan-500/20 shadow-[0_0_8px_rgba(34,211,238,0.02)]" 
                              : "bg-slate-950/20 border-slate-900 opacity-60"
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-extrabold text-white">{med.name}</span>
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                                isActive 
                                  ? "bg-emerald-950 text-emerald-400 border-emerald-500/20" 
                                  : "bg-slate-850 text-slate-400 border-slate-800"
                              }`}>
                                {isActive ? "● Activo" : "● Suspendido"}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-3xs text-slate-400 font-medium">
                              <p>Dosis: <strong className="text-slate-300">{med.dose}</strong></p>
                              <p>Frecuencia: <strong className="text-slate-300">{med.frequency}</strong></p>
                              <p className="col-span-2">Indicado por: <strong className="text-slate-300">{med.professional}</strong></p>
                              {med.startDate && <p className="col-span-2">Inicio: <strong className="text-slate-300 font-mono">{med.startDate}</strong></p>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                            <button
                              type="button"
                              onClick={() => {
                                if (onUpdateResident) {
                                  const updated = (activeResident.medications || []).map(m => {
                                    if (m.id === med.id) {
                                      return { ...m, status: (m.status === "activo" ? "suspendido" : "activo") as "activo" | "suspendido" };
                                    }
                                    return m;
                                  });
                                  onUpdateResident({
                                    ...activeResident,
                                    medications: updated
                                  });
                                }
                              }}
                              className="px-2.5 py-1 text-3xs font-extrabold border border-slate-850 hover:border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer transition-colors"
                            >
                              Suspender/Reactivar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`¿Seguro de que desea eliminar permanentemente la droga ${med.name} del esquema clínico?`)) {
                                  if (onUpdateResident) {
                                    const filtered = (activeResident.medications || []).filter(m => m.id !== med.id);
                                    onUpdateResident({
                                      ...activeResident,
                                      medications: filtered
                                    });
                                  }
                                }
                              }}
                              className="p-1.5 text-red-400 hover:text-red-300 bg-red-955/20 border border-red-500/20 hover:bg-red-900/20 rounded-lg cursor-pointer transition-colors"
                              title="Eliminar del esquema clínico"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="bg-slate-950/25 p-6 rounded-xl text-center border border-dashed border-slate-850">
                      <HelpCircle size={20} className="mx-auto text-slate-600 mb-1.5" />
                      <p className="text-3xs font-bold text-slate-500 uppercase tracking-widest">No se registran fármacos indicados actualmente</p>
                      <p className="text-[10px] text-slate-600 mt-1">Cargue un medicamento utilizando el formulario clínico inferior si el residente posee indicación.</p>
                    </div>
                  )}
                </div>

                {/* FORM: ADD NEW MEDICATION */}
                <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850 space-y-4">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Plus size={14} className="text-cyan-400" />
                    Registrar Nueva Indicación de Psicofármaco
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    
                    {/* PREDICTIVE DRUG SEARCH */}
                    <div className="space-y-1.5 relative">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Droga / Principio Activo</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={newMedName}
                          onChange={(e) => {
                            setNewMedName(e.target.value);
                            setMedSearchFocus(true);
                          }}
                          onFocus={() => setMedSearchFocus(true)}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-semibold"
                          placeholder="Escriba para filtrar (Ej: Sertralina, Risperidona)..."
                        />
                        {newMedName && (
                          <button
                            type="button"
                            onClick={() => setNewMedName("")}
                            className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-300"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>

                      {/* Floating Autocomplete List */}
                      {medSearchFocus && newMedName && (
                        <div className="absolute z-20 left-0 right-0 mt-1.5 bg-slate-900 border border-slate-800 rounded-xl max-h-40 overflow-y-auto shadow-xl">
                          {PREDICTIVE_MEDICATIONS.filter(med => 
                            med.toLowerCase().includes(newMedName.toLowerCase())
                          ).map((med, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                // Extract the clean name before parenthetical category if possible
                                const clean = med.split(" (")[0];
                                setNewMedName(clean);
                                setMedSearchFocus(false);
                              }}
                              className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:text-cyan-400 hover:bg-slate-950 transition-colors border-b border-slate-850/40 font-medium"
                            >
                              💊 {med}
                            </button>
                          ))}
                          {PREDICTIVE_MEDICATIONS.filter(med => 
                            med.toLowerCase().includes(newMedName.toLowerCase())
                          ).length === 0 && (
                            <div className="p-2 text-4xs text-slate-500 text-center uppercase tracking-widest">
                              Presione Enter para agregar "{newMedName}" como droga personalizada
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Dosificación / Concentración</label>
                      <input
                        type="text"
                        value={newMedDose}
                        onChange={(e) => setNewMedDose(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-semibold"
                        placeholder="Ej: 50 mg, 1 comprimido completo..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Horarios / Frecuencia</label>
                      <input
                        type="text"
                        value={newMedFreq}
                        onChange={(e) => setNewMedFreq(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-semibold"
                        placeholder="Ej: Cada 12 hs, En el desayuno..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Profesional Psiquiatra de Cabecera</label>
                      <input
                        type="text"
                        value={newMedProf}
                        onChange={(e) => setNewMedProf(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-semibold"
                        placeholder="Ej: Dr. Esteban Altieri"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Fecha de Inicio de Toma</label>
                      <input
                        type="date"
                        value={newMedStart}
                        onChange={(e) => setNewMedStart(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-mono"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (!newMedName.trim()) {
                            alert("Ingrese el nombre de la droga farmacológica.");
                            return;
                          }
                          const newMedObj: ResidentMedication = {
                            id: `m-${Date.now()}`,
                            name: newMedName.trim(),
                            dose: newMedDose.trim() || "N/A",
                            frequency: newMedFreq.trim() || "N/A",
                            professional: newMedProf.trim() || "Dr. Esteban Altieri (Psiquiatra)",
                            startDate: newMedStart || new Date().toISOString().split("T")[0],
                            status: "activo"
                          };

                          if (onUpdateResident) {
                            const updatedMeds = [...(activeResident.medications || []), newMedObj];
                            onUpdateResident({
                              ...activeResident,
                              medications: updatedMeds
                            });
                          }

                          // Clear fields
                          setNewMedName("");
                          setNewMedDose("");
                          setNewMedFreq("");
                          setNewMedProf("");
                          setNewMedStart("");
                          setMedSearchFocus(false);
                        }}
                        className="w-full py-2 bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-400 text-3xs font-extrabold rounded-lg uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={13} />
                        Cargar al Esquema Clínico
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: DISEASES & DIAGNOSES (CIE-10 FILTER) */}
            {folderTab === "enfermedades" && (
              <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 shadow-md space-y-6 animate-fade-in" id="diseases-tab-container">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <span className="text-cyan-400"><FolderOpen size={18} /></span>
                  <div>
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Historial Clínico de Diagnósticos (CIE-10 / ICD-10)</h3>
                    <p className="text-[10px] text-slate-500 font-medium">Diagnósticos oficiales según estándar internacional CIE-10 para salud mental y comorbilidades</p>
                  </div>
                </div>

                {/* CURRENT DIAGNOSES CARDS LIST */}
                <div className="space-y-3.5">
                  {(activeResident.diseases || []).length > 0 ? (
                    (activeResident.diseases || []).map((disease) => {
                      return (
                        <div 
                          key={disease.id}
                          className="p-4 bg-slate-950/60 border border-slate-850/80 rounded-xl flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-mono text-3xs font-black text-slate-950 bg-cyan-400 px-2 py-0.5 rounded-md shadow-xs shrink-0 select-none">
                                {disease.code}
                              </span>
                              <strong className="text-xs text-white uppercase">{disease.name}</strong>
                              
                              <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                                disease.severity === "grave" 
                                  ? "bg-red-955 text-red-400 border-red-500/20 shadow-[0_0_8px_rgba(239,68,68,0.12)]" 
                                  : disease.severity === "moderado"
                                    ? "bg-amber-950/70 text-amber-400 border-amber-500/20"
                                    : "bg-blue-950 text-blue-400 border-blue-500/20"
                              }`}>
                                {disease.severity}
                              </span>
                            </div>

                            <div className="text-3xs text-slate-400 space-y-1">
                              {disease.dateOfDiagnosis && (
                                <p className="font-medium">
                                  Fecha de Diagnóstico: <strong className="text-slate-300 font-mono">{disease.dateOfDiagnosis}</strong>
                                </p>
                              )}
                              {disease.notes && (
                                <p className="text-slate-300 italic font-sans leading-relaxed pt-1 border-t border-slate-900/60 whitespace-pre-line">
                                  "{disease.notes}"
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Seguro que desea eliminar el diagnóstico ${disease.code} - ${disease.name}?`)) {
                                if (onUpdateResident) {
                                  const filtered = (activeResident.diseases || []).filter(d => d.id !== disease.id);
                                  onUpdateResident({
                                    ...activeResident,
                                    diseases: filtered
                                  });
                                }
                              }
                            }}
                            className="p-1.5 text-red-400 hover:text-red-300 bg-red-955/20 border border-red-500/20 hover:bg-red-900/20 rounded-lg cursor-pointer transition-colors self-end sm:self-auto shrink-0"
                            title="Eliminar diagnóstico oficial"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <div className="bg-slate-950/25 p-6 rounded-xl text-center border border-dashed border-slate-850">
                      <HelpCircle size={20} className="mx-auto text-slate-600 mb-1.5" />
                      <p className="text-3xs font-bold text-slate-500 uppercase tracking-widest">No se registran diagnósticos estructurados</p>
                      <p className="text-[10px] text-slate-600 mt-1">Sugerimos registrar diagnósticos CIE-10 para normalizar el historial médico del paciente.</p>
                    </div>
                  )}
                </div>

                {/* FORM: ADD NEW DIAGNOSIS */}
                <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850 space-y-4">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Plus size={14} className="text-cyan-400" />
                    Registrar Diagnóstico Estándar CIE-10
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    
                    {/* CIE-10 SEARCH */}
                    <div className="space-y-1.5 md:col-span-2 relative">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Buscador Diagnóstico Predictivo (Nombre o Código)</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={newDiagName}
                          onChange={(e) => {
                            setNewDiagName(e.target.value);
                            setDiagSearchFocus(true);
                          }}
                          onFocus={() => setDiagSearchFocus(true)}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-semibold"
                          placeholder="Filtre por patología o código CIE-10 (Ej: F84, Trastorno bipolar)..."
                        />
                        {newDiagName && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewDiagName("");
                              setNewDiagCode("");
                            }}
                            className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-300"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>

                      {/* Floating Autocomplete Dropdown */}
                      {diagSearchFocus && newDiagName && (
                        <div className="absolute z-20 left-0 right-0 mt-1.5 bg-slate-900 border border-slate-800 rounded-xl max-h-40 overflow-y-auto shadow-xl">
                          {PREDICTIVE_DIAGNOSES.filter(diag => 
                            diag.code.toLowerCase().includes(newDiagName.toLowerCase()) || 
                            diag.name.toLowerCase().includes(newDiagName.toLowerCase())
                          ).map((diag, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setNewDiagCode(diag.code);
                                setNewDiagName(diag.name);
                                setDiagSearchFocus(false);
                              }}
                              className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:text-cyan-400 hover:bg-slate-950 transition-colors border-b border-slate-850/40 font-medium"
                            >
                              🩺 <span className="font-mono text-cyan-400 font-bold bg-cyan-955/20 px-1 py-0.5 rounded text-[10px] mr-1">{diag.code}</span> {diag.name}
                            </button>
                          ))}
                          {PREDICTIVE_DIAGNOSES.filter(diag => 
                            diag.code.toLowerCase().includes(newDiagName.toLowerCase()) || 
                            diag.name.toLowerCase().includes(newDiagName.toLowerCase())
                          ).length === 0 && (
                            <div className="p-2 text-4xs text-slate-500 text-center uppercase tracking-widest">
                              Presione Enter para registrar "{newDiagName}" como patología personalizada
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Código Oficial CIE-10</label>
                      <input
                        type="text"
                        value={newDiagCode}
                        onChange={(e) => setNewDiagCode(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono text-xs focus:outline-hidden focus:border-cyan-400 font-bold"
                        placeholder="Ej: F31.9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest font-sans">Nivel de Severidad</label>
                      <select
                        value={newDiagSeverity}
                        onChange={(e) => setNewDiagSeverity(e.target.value as "leve" | "moderado" | "grave")}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-bold"
                      >
                        <option value="leve">Leve</option>
                        <option value="moderado">Moderado</option>
                        <option value="grave">Grave</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Fecha Diagnóstico</label>
                      <input
                        type="date"
                        value={newDiagDate}
                        onChange={(e) => setNewDiagDate(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Notas Clínicas Adicionales</label>
                      <textarea
                        value={newDiagNotes}
                        onChange={(e) => setNewDiagNotes(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-hidden focus:border-cyan-400 text-xs font-sans leading-relaxed"
                        placeholder="Ingrese especificaciones (Ej: rango de litemia deseada, precauciones ante estímulos sonoros, etc.)..."
                      />
                    </div>

                    <div className="md:col-span-3 flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!newDiagCode.trim() || !newDiagName.trim()) {
                            alert("Por favor ingrese tanto el código CIE-10 como el nombre del diagnóstico.");
                            return;
                          }
                          const newDiagObj: ResidentDisease = {
                            id: `d-${Date.now()}`,
                            code: newDiagCode.trim().toUpperCase(),
                            name: newDiagName.trim(),
                            severity: newDiagSeverity,
                            dateOfDiagnosis: newDiagDate || new Date().toISOString().split("T")[0],
                            notes: newDiagNotes.trim() || undefined
                          };

                          if (onUpdateResident) {
                            const updatedDiseases = [...(activeResident.diseases || []), newDiagObj];
                            onUpdateResident({
                              ...activeResident,
                              diseases: updatedDiseases
                            });
                          }

                          // Clear fields
                          setNewDiagCode("");
                          setNewDiagName("");
                          setNewDiagSeverity("moderado");
                          setNewDiagDate("");
                          setNewDiagNotes("");
                          setDiagSearchFocus(false);
                        }}
                        className="px-6 py-2 bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-400 text-3xs font-extrabold rounded-lg uppercase transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={13} />
                        Cargar Diagnóstico Estructurado
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: CLINICAL ACCESS SECURITY CONFIGURATION */}
            {folderTab === "accesos" && currentUser?.role === "admin" && (
              <div className="space-y-6 animate-fade-in bg-slate-900/60 p-6 rounded-xl border border-slate-800" id="access-control-panel">
                <div className="border-b border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-200 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                      <Lock className="text-cyan-400 animate-pulse" size={16} />
                      Control de Acceso Granular por Residente
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-mono">
                      Restrinja el acceso a la historia clínica de <span className="text-cyan-400 font-bold">{activeResident.name} {activeResident.surname}</span> de acuerdo a la Ley N° 26.529.
                    </p>
                  </div>
                  <div className="bg-cyan-955/20 border border-cyan-500/20 text-cyan-400 font-bold rounded-lg px-2.5 py-1 text-4xs uppercase font-mono">
                    Ley N° 26.529 Compliance
                  </div>
                </div>

                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-850 text-xs leading-relaxed text-slate-300">
                  <p className="font-semibold text-white mb-1">💡 ¿Cómo funciona el control de accesos?</p>
                  <p className="text-[11px] text-slate-400">
                    Por defecto, si no selecciona ninguna restricción específica, <strong>todos los profesionales de salud autorizados</strong> podrán ingresar al legajo. Si selecciona usuarios o especialidades específicas, el sistema bloqueará proactivamente el legajo a cualquier usuario que no cumpla con los criterios indicados. Los administradores siempre conservan acceso absoluto de lectura, escritura y auditoría.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  {/* Column 1: Restrict by Usernames */}
                  <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850 space-y-4">
                    <h4 className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-900 pb-2">
                      <User size={13} className="text-cyan-400" />
                      Usuarios Específicos Autorizados
                    </h4>
                    
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {clinicalUsers.filter(u => u.role !== "admin").map(u => {
                        const isAllowed = (activeResident.allowedUsernames || []).includes(u.username);
                        return (
                          <label key={u.username} className="flex items-center justify-between p-2 rounded-lg bg-slate-950/60 hover:bg-slate-950 border border-slate-850 transition-colors cursor-pointer">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isAllowed}
                                onChange={(e) => {
                                  if (!onUpdateResident) return;
                                  let currentList = activeResident.allowedUsernames || [];
                                  if (e.target.checked) {
                                    currentList = [...currentList, u.username];
                                  } else {
                                    currentList = currentList.filter(un => un !== u.username);
                                  }
                                  onUpdateResident({
                                    ...activeResident,
                                    allowedUsernames: currentList
                                  });
                                }}
                                className="rounded border-slate-800 text-cyan-500 focus:ring-cyan-500 bg-slate-900"
                              />
                              <div>
                                <p className="text-3xs font-bold text-white">{u.fullName}</p>
                                <p className="text-4xs text-slate-500 uppercase font-mono">{u.username} ({u.specialty || "General"})</p>
                              </div>
                            </div>
                            <span className="text-4xs bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-slate-400 font-bold uppercase">{u.role}</span>
                          </label>
                        );
                      })}
                      {clinicalUsers.filter(u => u.role !== "admin").length === 0 && (
                        <p className="text-4xs text-slate-500 italic text-center py-4">No hay otros profesionales registrados para asignar.</p>
                      )}
                    </div>
                  </div>

                  {/* Column 2: Restrict by Specialties */}
                  <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850 space-y-4">
                    <h4 className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-900 pb-2">
                      <Activity size={13} className="text-cyan-400" />
                      Especialidades Autorizadas
                    </h4>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {["Psiquiatría", "Psicología", "Kinesiología", "Fonoaudiología", "Terapia Ocupacional", "Trabajo Social", "Nutrición", "Enfermería", "Clínica Médica"].map(spec => {
                        const isAllowed = (activeResident.allowedSpecialties || []).includes(spec);
                        return (
                          <label key={spec} className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-950/60 hover:bg-slate-950 border border-slate-850 transition-colors cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isAllowed}
                              onChange={(e) => {
                                if (!onUpdateResident) return;
                                let currentSpecs = activeResident.allowedSpecialties || [];
                                if (e.target.checked) {
                                  currentSpecs = [...currentSpecs, spec];
                                } else {
                                  currentSpecs = currentSpecs.filter(s => s !== spec);
                                }
                                onUpdateResident({
                                  ...activeResident,
                                  allowedSpecialties: currentSpecs
                                });
                              }}
                              className="rounded border-slate-800 text-cyan-500 focus:ring-cyan-500 bg-slate-900"
                            />
                            <div>
                              <p className="text-3xs font-bold text-white uppercase tracking-wider">{spec}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-800">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (onUpdateResident) {
                          onUpdateResident({
                            ...activeResident,
                            allowedUsernames: [],
                            allowedSpecialties: []
                          });
                          if (onAddAuditLog && currentUser) {
                            onAddAuditLog({
                              username: currentUser.username,
                              userFullName: currentUser.fullName,
                              role: currentUser.role,
                              action: "RESTABLECER_ACCESOS",
                              description: `Restablecimiento de restricciones de acceso para el residente: ${activeResident.name} ${activeResident.surname}`,
                              patientId: activeResident.id,
                              patientName: `${activeResident.name} ${activeResident.surname}`,
                              metadata: { ip: "192.168.1.104", client: "AI Studio Admin Console" }
                            });
                          }
                          alert("Se han restablecido los permisos. Acceso liberado para todos los profesionales autorizados.");
                        }
                      }}
                      className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 text-4xs font-black rounded-lg uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Permitir Acceso a Todos
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (onAddAuditLog && currentUser) {
                        onAddAuditLog({
                          username: currentUser.username,
                          userFullName: currentUser.fullName,
                          role: currentUser.role,
                          action: "ACTUALIZAR_ACCESOS",
                          description: `Actualización de directivas de seguridad y control de acceso para el residente: ${activeResident.name} ${activeResident.surname}. Permitidos: Usernames=[${(activeResident.allowedUsernames || []).join(", ") || "Todos"}], Especialidades=[${(activeResident.allowedSpecialties || []).join(", ") || "Todas"}]`,
                          patientId: activeResident.id,
                          patientName: `${activeResident.name} ${activeResident.surname}`,
                          metadata: { ip: "192.168.1.104", client: "AI Studio Admin Console" }
                        });
                      }
                      alert("Configuración de acceso guardada correctamente y registrada en la bitácora de auditoría inmutable.");
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-650 to-teal-600 hover:from-emerald-600 hover:to-teal-500 text-slate-950 text-3xs font-black rounded-lg uppercase tracking-wider shadow-md transition-all cursor-pointer"
                  >
                    Guardar y Registrar en Auditoría
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-slate-900 rounded-xl p-12 text-center border border-slate-800/80 shadow-md">
            <FolderOpen className="mx-auto text-slate-600 mb-2" size={32} />
            <h3 className="font-bold text-white text-sm">Selecciona un Residente</h3>
            <p className="text-xs text-slate-400 mt-1">Elige un residente del panel izquierdo para consultar todo su legajo clínico unificado.</p>
          </div>
        )}
      </div>
      </div>
      ) : (
        /* INTERACTIVE GLOBAL CLINICAL RECORDS SEARCH ENGINE */
        <div className="space-y-6 animate-fade-in" id="global-search-container">
          
          {/* A. Advanced Filter Panel */}
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800/80 shadow-md space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-800">
              <span className="text-4xs bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">Filtros Cruzados</span>
              <p className="text-3xs text-slate-400 font-medium">Configure los parámetros para buscar evoluciones clínicas transversales</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              
              {/* 1. Patient Name / DNI input */}
              <div className="space-y-1.5">
                <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Paciente / DNI</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 text-slate-500" size={13} />
                  <input
                    type="text"
                    placeholder="Ej. Sofía González, 38.2..."
                    value={globalSearch}
                    onChange={(e) => setGlobalSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
                  />
                </div>
              </div>

              {/* 2. Specialist input */}
              <div className="space-y-1.5">
                <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Profesional / Firma</label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-slate-500" size={13} />
                  <input
                    type="text"
                    placeholder="Ej. Gómez, María Luz..."
                    value={globalSpecialist}
                    onChange={(e) => setGlobalSpecialist(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
                  />
                </div>
              </div>

              {/* 3. Document Category selection (added for Ley 26529 audit) */}
              <div className="space-y-1.5">
                <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Sección Historia Clínica</label>
                <select
                  value={globalCategory}
                  onChange={(e) => setGlobalCategory(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 font-medium"
                >
                  <option value="all">Todas las Secciones</option>
                  <option value="evolucion">Evolución Interdisciplinaria</option>
                  <option value="consentimiento">Consentimiento Informado (Art. 7 Ley 26529)</option>
                  <option value="indicaciones">Hoja de Indicaciones Médicas</option>
                  <option value="enfermeria">Planilla de Enfermería</option>
                  <option value="quirurgico">Protocolo Quirúrgico</option>
                  <option value="dietaria">Prescripción Dietaria</option>
                  <option value="vacunacion">Certificado de Vacunación</option>
                  <option value="estudios">Estudios y Prácticas Realizadas/Rechazadas</option>
                </select>
              </div>

              {/* 4. Clinical Specialty select */}
              <div className="space-y-1.5">
                <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Especialidad Clínica</label>
                <select
                  value={globalSpecialty}
                  onChange={(e) => setGlobalSpecialty(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 font-medium"
                >
                  <option value="all">Todas las Especialidades</option>
                  {allSpecialties.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* 5. Monthly Period select */}
              <div className="space-y-1.5">
                <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Período Mensual</label>
                <select
                  value={globalPeriod}
                  onChange={(e) => setGlobalPeriod(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 font-medium"
                >
                  <option value="all">Todos los Períodos</option>
                  {allPeriods.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* 6. Deep observations search */}
              <div className="space-y-1.5">
                <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Término Clínico (Contenido)</label>
                <div className="relative">
                  <FileText className="absolute left-3 top-2.5 text-slate-500" size={13} />
                  <input
                    type="text"
                    placeholder="Ej. fobia, respiración, crisis..."
                    value={globalTerm}
                    onChange={(e) => setGlobalTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 placeholder:text-slate-600"
                  />
                </div>
              </div>

            </div>

            {/* Sub-Filters / Exact Date Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2.5 border-t border-slate-800/60">
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <label className="text-4xs font-bold text-slate-400 uppercase tracking-widest shrink-0">Filtrar por Fecha Exacta:</label>
                <input
                  type="date"
                  value={globalDate}
                  onChange={(e) => setGlobalDate(e.target.value)}
                  className="px-2.5 py-1 border border-slate-800 rounded-lg text-3xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 font-mono"
                />
                {globalDate && (
                  <button 
                    type="button"
                    onClick={() => setGlobalDate("")}
                    className="text-4xs font-extrabold text-red-400 hover:text-red-300 uppercase transition-colors text-xs font-bold ml-2"
                  >
                    Quitar fecha
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setGlobalSearch("");
                  setGlobalSpecialist("");
                  setGlobalSpecialty("all");
                  setGlobalPeriod("all");
                  setGlobalTerm("");
                  setGlobalDate("");
                }}
                className="text-4xs font-extrabold text-cyan-400 hover:text-cyan-300 uppercase tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer bg-slate-950/80 px-3.5 py-1.5 rounded-lg border border-slate-800"
              >
                Reestablecer Filtros
              </button>
            </div>
          </div>

          {/* B. Results Overview Status */}
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
            <h3 className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
              <FileText className="text-cyan-400" size={16} />
              Resultados de la Búsqueda ({filteredGlobalReports.length})
            </h3>
            <span className="text-4xs text-slate-500 font-bold uppercase tracking-widest">
              Mostrando registros ordenados por fecha descendiente
            </span>
          </div>

          {/* C. Expandable Records Card List */}
          <div className="space-y-4">
            {filteredGlobalReports.map((report) => {
              const res = residents.find(r => r.id === report.residentId);
              const isExpanded = expandedReportId === report.id;
              
              return (
                <div 
                  key={report.id} 
                  className={`bg-slate-900 border rounded-xl p-5 shadow-sm transition-all duration-300 space-y-4 relative ${
                    isExpanded 
                      ? "border-cyan-500/40 bg-slate-900/90 shadow-[0_0_15px_rgba(34,211,238,0.05)]" 
                      : "border-slate-800/80 hover:border-slate-700/80 hover:bg-slate-900/60"
                  }`}
                >
                  {/* Card Header: Resident details & Specialist metadata */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-850">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-slate-950 font-black flex items-center justify-center text-xs shadow-xs shrink-0">
                        {res ? `${res.name[0]}${res.surname[0]}` : "??"}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-100 text-xs">
                            {res ? `${res.name} ${res.surname}` : "Residente Desconocido"}
                          </h4>
                          <span className="text-[9px] bg-cyan-950 text-cyan-400 border border-cyan-500/20 font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                            {res?.dni ? `DNI ${res.dni}` : "Residente"}
                          </span>
                        </div>
                        <p className="text-3xs text-slate-400 font-bold mt-0.5 text-cyan-450">
                          {res?.diagnostic || "Sin historial clínico especificado"}
                        </p>
                      </div>
                    </div>

                    {/* Specialist info */}
                    <div className="flex items-center gap-3 justify-between md:justify-end">
                      <div className="text-left md:text-right">
                        <div className="flex items-center gap-1.5 justify-start md:justify-end flex-wrap">
                          <span className="font-bold text-white text-3xs">{report.professionalName}</span>
                          <span className="text-[9px] bg-cyan-950 text-cyan-400 border border-cyan-500/20 font-extrabold px-1.5 py-0.2 rounded-full">
                            {report.professionalSpecialty}
                          </span>
                          <span className={`text-[9px] px-1.5 py-0.2 rounded-full border font-bold ${
                            CATEGORY_LABELS[report.category || "evolucion"]?.style || "bg-blue-950/60 text-blue-400 border-blue-500/30"
                          }`}>
                            💼 {CATEGORY_LABELS[report.category || "evolucion"]?.label || "Evolución Interdisciplinaria"}
                          </span>
                        </div>
                        <p className="text-3xs text-slate-500 mt-0.5 flex items-center justify-start md:justify-end gap-1 font-medium">
                          <Calendar size={11} className="text-cyan-500" />
                          Registrado el {report.date} • Período: <strong>{report.period}</strong>
                        </p>
                      </div>

                      {/* Expand / Collapse trigger */}
                      <button
                        type="button"
                        onClick={() => setExpandedReportId(isExpanded ? null : report.id)}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-950 hover:text-cyan-400 text-slate-400 transition-all cursor-pointer border border-slate-800 shrink-0"
                        title={isExpanded ? "Contraer observaciones" : "Expandir observaciones completas"}
                      >
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Observation text content with smart truncating */}
                  <div 
                    onClick={() => setExpandedReportId(isExpanded ? null : report.id)}
                    className={`text-xs leading-relaxed font-sans cursor-pointer transition-all ${
                      isExpanded 
                        ? "text-slate-200 bg-slate-950/40 p-4 rounded-xl border border-slate-850/80 whitespace-pre-line" 
                        : "text-slate-400 hover:text-slate-300 line-clamp-3 hover:bg-slate-950/10 p-1 rounded"
                    }`}
                  >
                    {report.observations}
                  </div>

                  {/* Expanded block with actions & attachments */}
                  {isExpanded && (
                    <div className="pt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-850/80 animate-fade-in">
                      {/* Attachments inside card */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {report.attachments && report.attachments.length > 0 ? (
                          <>
                            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Anexos:</span>
                            {report.attachments.map((file, idx) => (
                              <div key={idx} className="flex items-center gap-1 bg-slate-950/50 px-2 py-0.5 rounded text-3xs border border-slate-800 hover:border-cyan-500/30 transition-all text-slate-300">
                                <FileText size={11} className="text-cyan-400" />
                                <span className="font-semibold max-w-[120px] truncate">{file.name}</span>
                              </div>
                            ))}
                          </>
                        ) : (
                          <span className="text-4xs text-slate-500 italic font-medium">Sin archivos clínicos anexos</span>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onEditInitiated(report)}
                          className="text-3xs text-cyan-400 bg-cyan-950/40 border border-cyan-500/30 hover:bg-cyan-900/40 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Edit2 size={10} />
                          Modificar
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm("¿Está seguro de que desea eliminar permanentemente este informe de evolución? Esta acción no se puede deshacer de forma local ni en la nube.")) {
                              onDeleteReport && onDeleteReport(report.id);
                            }
                          }}
                          className="text-3xs text-red-400 bg-red-955/40 border border-red-500/30 hover:bg-red-900/40 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Trash2 size={10} />
                          Eliminar
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePrintSingle(report)}
                          className="text-3xs text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 hover:bg-emerald-900/40 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Printer size={10} />
                          Imprimir Ficha
                        </button>

                        {report.printedStatus === "printed" ? (
                          <span className="text-3xs text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                            <CheckCircle2 size={11} /> Impreso en Secretaría
                          </span>
                        ) : (
                          <span className="text-3xs text-amber-400 bg-amber-950/40 border border-amber-500/20 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                            <Clock size={11} /> En Cola de Imprenta
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredGlobalReports.length === 0 && (
              <div className="bg-slate-900 rounded-xl p-12 text-center border border-slate-800/80 shadow-md">
                <HelpCircle className="mx-auto text-slate-600 mb-2" size={32} />
                <h4 className="font-bold text-white text-sm">No se encontraron evoluciones</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  No hay registros clínicos que coincidan con los filtros seleccionados (paciente, profesional, especialidad, período, fecha o palabra clave).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setGlobalSearch("");
                    setGlobalSpecialist("");
                    setGlobalSpecialty("all");
                    setGlobalPeriod("all");
                    setGlobalTerm("");
                    setGlobalDate("");
                  }}
                  className="mt-4 px-4 py-2 bg-slate-950 text-cyan-400 border border-cyan-500/20 rounded-xl text-3xs font-extrabold hover:bg-slate-900 transition-all uppercase tracking-wider cursor-pointer"
                >
                  Restaurar Filtros de Búsqueda
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. PRINT ONLY COMPONENT (Invisible in screen, visible in @media print) */}
      {activeResidentForPrint && (
        <div className="hidden print:block bg-white text-black font-sans w-full leading-normal p-4" id="print-document-container">
          {printSingleReport ? (
            /* INDIVIDUAL REPORT SHEET (PLANILLA DE EVOLUCIÓN CLÍNICA) */
            <div className="max-w-3xl mx-auto p-6 md:p-10 text-xs border border-black rounded-lg bg-white" id="single-report-print-sheet">
              {/* Institutional Header with Logo */}
              <div className="border-b-2 border-black pb-4 mb-5 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 border-2 border-black rounded-xl flex flex-col items-center justify-center bg-gray-50 shrink-0">
                    <span className="font-serif font-extrabold text-xs tracking-tighter">EU</span>
                    <span className="text-[8px] font-bold leading-none -mt-1 text-gray-700">ε</span>
                  </div>
                  <div>
                    <h1 className="text-xl font-black tracking-widest text-black">EUNOIA</h1>
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-900">Hogar y Centro de Día</p>
                    <p className="text-[8px] text-gray-500 font-medium italic">Soporte Clínico y Rehabilitación Interdisciplinaria de Salud Mental</p>
                  </div>
                </div>
                <div className="text-right text-[10px] space-y-0.5">
                  <p className="text-sm font-black text-black uppercase tracking-wider">Planilla de Evolución Clínica</p>
                  <p className="text-gray-650"><strong>Fecha de Emisión:</strong> {new Date().toLocaleDateString()}</p>
                </div>
              </div>

              {/* Main Metadata Table Grid - Planilla Style */}
              <div className="mb-5 border border-black rounded-md overflow-hidden bg-gray-50/20">
                <div className="grid grid-cols-12 border-b border-black">
                  <div className="col-span-8 p-3 border-r border-black">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">DATOS DEL INTERNO / RESIDENTE</span>
                    <strong className="text-sm uppercase font-black text-black">{activeResidentForPrint.name} {activeResidentForPrint.surname}</strong>
                  </div>
                  <div className="col-span-4 p-3">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">DNI</span>
                    <strong className="text-sm font-black text-black">{activeResidentForPrint.dni || "N/A"}</strong>
                  </div>
                </div>
 
                <div className="grid grid-cols-12 border-b border-black">
                  <div className="col-span-6 p-3 border-r border-black">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">FECHA DE NACIMIENTO</span>
                    <strong className="text-xs font-bold text-black">{activeResidentForPrint.birthDate || "N/A"}</strong>
                  </div>
                  <div className="col-span-6 p-3">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">PERÍODO DE EVOLUCIÓN (MES)</span>
                    <strong className="text-xs font-black text-black uppercase">{printSingleReport.period}</strong>
                  </div>
                </div>
 
                <div className="grid grid-cols-12 border-b border-black">
                  <div className="col-span-8 p-3 border-r border-black">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">PROFESIONAL FIRMANTE</span>
                    <strong className="text-xs font-bold text-black">{printSingleReport.professionalName}</strong>
                  </div>
                  <div className="col-span-4 p-3">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">ESPECIALIDAD / ÁREA</span>
                    <strong className="text-xs font-bold text-black">{printSingleReport.professionalSpecialty}</strong>
                  </div>
                </div>
 
                <div className="grid grid-cols-12">
                  <div className="col-span-6 p-3 border-r border-black">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">DIAGNÓSTICO GENERAL / H. CLÍNICO</span>
                    <strong className="text-[11px] font-semibold text-gray-800">{activeResidentForPrint.diagnostic || "Sin especificar"}</strong>
                  </div>
                  <div className="col-span-6 p-3">
                    <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">FECHA DE REGISTRO CLÍNICO</span>
                    <strong className="text-xs font-bold text-black">{printSingleReport.date}</strong>
                  </div>
                </div>
              </div>

              {/* Evolution Details Box */}
              <div className="border border-black rounded-md p-5 min-h-[350px] flex flex-col justify-between mb-6 bg-white">
                <div>
                  <h3 className="text-3xs font-black uppercase tracking-wider text-gray-700 border-b border-gray-300 pb-2 mb-4 flex items-center justify-between">
                    <span>Evolución Interdisciplinaria y Observaciones</span>
                    <span className="text-[8px] text-gray-400 font-normal">Documento Registrado Digitalmente</span>
                  </h3>
                  <div className="text-xs text-black leading-relaxed whitespace-pre-line font-sans tracking-wide">
                    {printSingleReport.observations}
                  </div>
                </div>

                {/* Footnote about security */}
                <div className="border-t border-gray-200 pt-3 mt-4 text-[8px] text-gray-400 italic">
                  * Esta evolución forma parte del legajo clínico unificado del Hogar y Centro de Día Eunoia. Su alteración o difusión no autorizada está penada por las leyes de protección de datos de salud vigentes.
                </div>
              </div>

              {/* Signatures Footer */}
              <div className="grid grid-cols-2 gap-12 text-center text-xs mt-16 pt-4 break-inside-avoid">
                <div className="flex flex-col items-center">
                  <div className="border-t border-black w-44 mt-8 mb-1.5" />
                  <p className="font-bold text-[10px] text-black uppercase">{printSingleReport.professionalName}</p>
                  <p className="text-[8px] text-gray-500">{printSingleReport.professionalSpecialty}</p>
                </div>
                <div className="flex flex-col items-center">
                  <div className="border-t border-black w-44 mt-8 mb-1.5" />
                  <p className="font-bold text-[10px] text-black uppercase">Dirección Médica</p>
                  <p className="text-[8px] text-gray-500">Hogar y Centro de Día Eunoia</p>
                </div>
              </div>
            </div>
          ) : (
            /* FULL LEGAJO DOCUMENT (MULTIPLE REPORTS OVERVIEW) */
            <div className="print:p-4 bg-white text-black font-sans w-full leading-normal" id="print-legajo-document">
              {/* Formal Header */}
              <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-end">
                <div>
                  <h1 className="text-xl font-bold uppercase tracking-wide">Eunoia</h1>
                  <p className="text-xs font-semibold text-gray-750">Hogar - Centro de Día • Legajos Clínicos Sincronizados</p>
                </div>
                <div className="text-right text-xs">
                  <p><strong>Fecha Impresión:</strong> {new Date().toLocaleDateString()}</p>
                  <p><strong>DNI Residente:</strong> {activeResidentForPrint.dni || "N/A"}</p>
                </div>
              </div>

              <h2 className="text-lg font-bold uppercase text-center bg-gray-100 py-1.5 border border-black mb-6">
                Legajo de Evolución Multidisciplinario de Residente
              </h2>

              {/* Resident Dossier Meta */}
              <div className="grid grid-cols-2 gap-4 mb-6 border border-black p-4 rounded text-xs bg-gray-50/50">
                <div>
                  <p className="mb-1"><strong>Nombre y Apellido:</strong> {activeResidentForPrint.name} {activeResidentForPrint.surname}</p>
                  <p className="mb-1"><strong>DNI:</strong> {activeResidentForPrint.dni || "N/A"}</p>
                  <p><strong>Fecha de Nacimiento:</strong> {activeResidentForPrint.birthDate || "N/A"}</p>
                </div>
                <div>
                  <p className="mb-1"><strong>Historial Clínico / Diagnóstico:</strong> {activeResidentForPrint.diagnostic || "Sin especificar"}</p>
                  <p className="mb-1"><strong>Ficha de Admisión:</strong> Recopilado en Legajo Central</p>
                  <p><strong>Especialidades intervinientes:</strong> {Array.from(new Set(residentReports.map(r => r.professionalSpecialty))).join(", ")}</p>
                </div>
              </div>

              {/* Individual Reports loop */}
              <div className="space-y-6">
                {residentReports.map((r, index) => (
                  <div key={r.id} className="border border-gray-300 p-4 rounded text-xs break-inside-avoid bg-white">
                    <div className="flex justify-between border-b border-gray-200 pb-2 mb-2 font-bold">
                      <span>REGISTRO {index + 1}: {r.professionalName} ({r.professionalSpecialty})</span>
                      <span>Fecha: {r.date} • Período: {r.period}</span>
                    </div>
                    <p className="leading-relaxed whitespace-pre-line mb-3">
                      {r.observations}
                    </p>
                  </div>
                ))}
              </div>

              {/* Signatures */}
              <div className="mt-16 grid grid-cols-2 gap-8 text-center text-xs break-inside-avoid">
                <div>
                  <div className="border-t border-black w-48 mx-auto mt-12" />
                  <p className="mt-2 font-semibold">Firma del Director de Eunoia</p>
                  <p className="text-gray-500 text-3xs">Dirección Médica General</p>
                </div>
                <div>
                  <div className="border-t border-black w-48 mx-auto mt-12" />
                  <p className="mt-2 font-semibold">Sello de Secretaría Administrativa</p>
                  <p className="text-gray-500 text-3xs">Secretaría de Legajos</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
