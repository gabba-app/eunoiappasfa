import React, { useState, useEffect, useRef } from "react";
import { EvolutionReport, Resident, FileAttachment, UserSession, CodifiedDiagnosis } from "../types";
import { SPECIALTIES } from "../mockData";
import { 
  User, Calendar, BookOpen, AlertCircle, UploadCloud, 
  Plus, CheckCircle2, FileText, Trash2, Shield, Mail, Printer, Edit3, XCircle,
  Mic, MicOff, HelpCircle, ExternalLink, Search, Check, ShieldAlert
} from "lucide-react";
import { CLINICAL_COGNITIVE_CATALOG, validateDiagnosisAgainstSchema } from "../utils/clinicalSchema";

interface ProfessionalFormProps {
  residents: Resident[];
  onAddResident: (resident: Resident) => void;
  onSubmitReport: (report: Omit<EvolutionReport, "id" | "createdAt">) => void;
  editingReport: EvolutionReport | null;
  onUpdateReport: (updatedReport: EvolutionReport) => void;
  onCancelEdit: () => void;
  currentUser: UserSession | null;
  reports?: EvolutionReport[];
}

export default function ProfessionalForm({ 
  residents, 
  onAddResident, 
  onSubmitReport,
  editingReport,
  onUpdateReport,
  onCancelEdit,
  currentUser,
  reports = []
}: ProfessionalFormProps) {
  // Print Single state
  const [printSingleReport, setPrintSingleReport] = useState<EvolutionReport | null>(null);

  // Codified Diagnosis (CIE-10 & SNOMED-CT)
  const [selectedDiagnosis, setSelectedDiagnosis] = useState<Omit<CodifiedDiagnosis, "clinicalStatus" | "verificationStatus"> | null>(null);
  const [clinicalStatus, setClinicalStatus] = useState<CodifiedDiagnosis["clinicalStatus"]>("active");
  const [verificationStatus, setVerificationStatus] = useState<CodifiedDiagnosis["verificationStatus"]>("confirmed");
  const [diagSearchText, setDiagSearchText] = useState("");
  const [showDiagDropdown, setShowDiagDropdown] = useState(false);

  // Resident fields
  const [selectedResidentId, setSelectedResidentId] = useState("");
  const [residentSearch, setResidentSearch] = useState("");
  const [showResidentDropdown, setShowResidentDropdown] = useState(false);
  
  // New resident quick create
  const [showNewResidentForm, setShowNewResidentForm] = useState(false);
  const [newResidentName, setNewResidentName] = useState("");
  const [newResidentSurname, setNewResidentSurname] = useState("");
  const [newResidentDni, setNewResidentDni] = useState("");
  const [newResidentDiagnostic, setNewResidentDiagnostic] = useState("");
  const [newResidentBirthDate, setNewResidentBirthDate] = useState("");

  // Professional info
  const [profName, setProfName] = useState("");
  const [profSpecialty, setProfSpecialty] = useState(SPECIALTIES[0]);
  const [period, setPeriod] = useState(() => {
    const d = new Date();
    const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  });
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [category, setCategory] = useState<"evolucion" | "consentimiento" | "indicaciones" | "enfermeria" | "quirurgico" | "dietaria" | "vacunacion" | "estudios">("evolucion");
  const [observations, setObservations] = useState("");

  // File attachments state
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Success and simulation messages after submitting
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<{ active: boolean; message: string; type: "success" | "loading" } | null>(null);

  // Voice transcription state
  const [isListening, setIsListening] = useState(false);
  const isListeningRef = useRef(false);
  const [speechSupported, setSpeechSupported] = useState<boolean | null>(null);
  const [recognition, setRecognition] = useState<any>(null);
  const recognitionRef = useRef<any>(null);
  const [showVoiceHelp, setShowVoiceHelp] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  
  // Real-time voice session previews
  const [sessionTranscript, setSessionTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const latestFinalTranscriptRef = useRef("");

  // Initialize browser Speech Recognition engine
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false; // Bypasses buggy continuous mode which duplicates on Android/Chrome
      rec.interimResults = true;
      rec.lang = "es-AR"; // Argentina / Latin American Spanish

      rec.onresult = (event: any) => {
        let finalTranscript = "";
        let interimTranscript = "";

        // Collect transcription for current short segment
        for (let i = 0; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        latestFinalTranscriptRef.current = finalTranscript;
        setSessionTranscript(finalTranscript);
        setInterimText(interimTranscript);
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setShowVoiceHelp(true);
          isListeningRef.current = false;
          setIsListening(false);
        }
      };

      rec.onend = () => {
        // Append this segment's finalized text to the main textarea
        const finalSessionText = latestFinalTranscriptRef.current.trim();
        if (finalSessionText) {
          setObservations(prev => {
            const trimmedPrev = prev.trim();
            return trimmedPrev ? `${trimmedPrev}\n\n${finalSessionText}` : finalSessionText;
          });
        }

        // Clear segment-specific transcripts for next pass
        latestFinalTranscriptRef.current = "";
        setSessionTranscript("");
        setInterimText("");

        // If user didn't stop, restart the speech recognition engine after a tiny delay
        if (isListeningRef.current) {
          setTimeout(() => {
            if (isListeningRef.current) {
              try {
                rec.start();
              } catch (err) {
                console.error("Failed to restart speech recognition:", err);
                isListeningRef.current = false;
                setIsListening(false);
              }
            }
          }, 80);
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = rec;
      setRecognition(rec);
    } else {
      setSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        isListeningRef.current = false;
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setShowVoiceHelp(true);
      return;
    }
    if (isListeningRef.current) {
      isListeningRef.current = false;
      setIsListening(false);
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.error("Error stopping speech recognition:", err);
      }
      setInterimText("");
      setSessionTranscript("");
    } else {
      try {
        isListeningRef.current = true;
        setIsListening(true);
        latestFinalTranscriptRef.current = "";
        setSessionTranscript("");
        setInterimText("");
        recognitionRef.current.start();
      } catch (err) {
        console.error("Error starting speech recognition:", err);
        isListeningRef.current = false;
        setIsListening(false);
        setShowVoiceHelp(true);
      }
    }
  };

  // Prefill professional info based on logged user
  useEffect(() => {
    if (currentUser && currentUser.role === "terapeuta") {
      setProfName(currentUser.fullName);
      if (currentUser.specialty && SPECIALTIES.includes(currentUser.specialty)) {
        setProfSpecialty(currentUser.specialty);
      }
    }
  }, [currentUser]);

  // Load editing report data if present
  useEffect(() => {
    if (editingReport) {
      setSelectedResidentId(editingReport.residentId);
      setResidentSearch(`${editingReport.residentName} ${editingReport.residentSurname}`);
      setProfName(editingReport.professionalName);
      setProfSpecialty(editingReport.professionalSpecialty);
      setPeriod(editingReport.period);
      setReportDate(editingReport.date);
      setCategory(editingReport.category || "evolucion");
      setObservations(editingReport.observations);
      setAttachments(editingReport.attachments || []);
      
      if (editingReport.codifiedDiagnosis) {
        setSelectedDiagnosis({
          cie10Code: editingReport.codifiedDiagnosis.cie10Code,
          cie10Text: editingReport.codifiedDiagnosis.cie10Text,
          snomedCode: editingReport.codifiedDiagnosis.snomedCode,
          snomedText: editingReport.codifiedDiagnosis.snomedText
        });
        setClinicalStatus(editingReport.codifiedDiagnosis.clinicalStatus);
        setVerificationStatus(editingReport.codifiedDiagnosis.verificationStatus);
        setDiagSearchText(`${editingReport.codifiedDiagnosis.cie10Code} - ${editingReport.codifiedDiagnosis.cie10Text}`);
      } else {
        setSelectedDiagnosis(null);
        setDiagSearchText("");
      }

      // Scroll to form smoothly
      document.getElementById("evolution-form")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [editingReport]);

  const hasResidentAccess = (r: Resident) => {
    if (!currentUser) return false;
    if (currentUser.role === "admin") return true;
    
    const usernames = r.allowedUsernames || [];
    const specialties = r.allowedSpecialties || [];
    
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

  // Filter residents based on search and access authorization rules
  const filteredResidents = residents
    .filter(hasResidentAccess)
    .filter(r => 
      `${r.name} ${r.surname}`.toLowerCase().includes(residentSearch.toLowerCase()) ||
      (r.dni && r.dni.replace(/\./g, "").includes(residentSearch.replace(/\./g, "")))
    );

  const handleSelectResident = (resident: Resident) => {
    setSelectedResidentId(resident.id);
    setResidentSearch(`${resident.name} ${resident.surname}`);
    setShowResidentDropdown(false);
  };

  const handleCreateResident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResidentName || !newResidentSurname) return;
    
    const newResident: Resident = {
      id: Math.random().toString(36).substring(2, 11),
      name: newResidentName,
      surname: newResidentSurname,
      dni: newResidentDni,
      birthDate: newResidentBirthDate,
      diagnostic: newResidentDiagnostic,
      active: true
    };
    
    onAddResident(newResident);
    setSelectedResidentId(newResident.id);
    setResidentSearch(`${newResident.name} ${newResident.surname}`);
    setShowNewResidentForm(false);
    
    // Reset fields
    setNewResidentName("");
    setNewResidentSurname("");
    setNewResidentDni("");
    setNewResidentDiagnostic("");
    setNewResidentBirthDate("");
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      addFiles(files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      addFiles(files);
    }
  };

  const addFiles = (files: FileList) => {
    const newFiles: FileAttachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      newFiles.push({
        name: file.name,
        size: `${sizeMB} MB`,
        type: file.type || "application/octet-stream"
      });
    }
    setAttachments(prev => [...prev, ...newFiles]);
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const clearForm = () => {
    setObservations("");
    setAttachments([]);
    setSelectedResidentId("");
    setResidentSearch("");
    setCategory("evolucion");
    setSelectedDiagnosis(null);
    setDiagSearchText("");
    setClinicalStatus("active");
    setVerificationStatus("confirmed");
    // Do not clear professional info for faster subsequent submissions
  };

  // Process report submissions (creation or edition)
  const handleSubmitReport = (actionType: "standard" | "email") => {
    if (!selectedResidentId) {
      alert("Por favor, selecciona un residente del padrón o registra uno nuevo.");
      return;
    }
    if (!profName.trim()) {
      alert("Por favor, ingresa el nombre del profesional.");
      return;
    }

    // Validación e imposición obligatoria de diagnóstico codificado bajo CIE-10 / SNOMED-CT (CWE-20)
    if (!selectedDiagnosis) {
      alert("ERROR DE SEGURIDAD CLÍNICA: Debe seleccionar obligatoriamente un diagnóstico clínico codificado (CIE-10 / SNOMED-CT) mediante el buscador predictivo oficial.");
      return;
    }

    const codified: CodifiedDiagnosis = {
      ...selectedDiagnosis,
      clinicalStatus,
      verificationStatus
    };

    // Validar el objeto diagnóstico contra el JSON Schema oficial
    const schemaValidation = validateDiagnosisAgainstSchema(codified);
    if (!schemaValidation.valid) {
      alert(`ERROR DE INTEROPERABILIDAD: Los datos clínicos de diagnóstico no cumplen con el JSON Schema de la Red Nacional de Salud Digital. Detalle: ${schemaValidation.error}`);
      return;
    }

    if (!observations.trim()) {
      alert("Por favor, escribe el informe de evolución en el campo de texto.");
      return;
    }

    const currentResident = residents.find(r => r.id === selectedResidentId);
    if (!currentResident) return;

    if (editingReport) {
      // Modify existing report
      const updatedReport: EvolutionReport = {
        ...editingReport,
        residentId: selectedResidentId,
        residentName: currentResident.name,
        residentSurname: currentResident.surname,
        period,
        date: reportDate,
        professionalName: profName,
        professionalSpecialty: profSpecialty,
        observations,
        attachments,
        category,
        codifiedDiagnosis: codified
      };
      
      onUpdateReport(updatedReport);
      
      if (actionType === "email") {
        simulateEmailDispatch(currentResident, profName, period, true);
      } else {
        setSuccessMessage(`¡Registro clínico de ${currentResident.name} ${currentResident.surname} actualizado con éxito! Se re-envió de inmediato a la impresora institucional.`);
      }
      onCancelEdit();
    } else {
      // Create new report
      onSubmitReport({
        residentId: selectedResidentId,
        residentName: currentResident.name,
        residentSurname: currentResident.surname,
        period,
        date: reportDate,
        professionalName: profName,
        professionalSpecialty: profSpecialty,
        observations,
        attachments,
        printedStatus: "pending",
        category,
        codifiedDiagnosis: codified
      });

      if (actionType === "email") {
        simulateEmailDispatch(currentResident, profName, period, false);
      } else {
        setSuccessMessage(`¡Informe de evolución de ${currentResident.name} ${currentResident.surname} subido correctamente! Se guardó de manera segura en Eunoia Nube y se envió la orden de impresión automática y silenciosa directamente a la oficina central (no requiere ningún paso adicional).`);
      }
    }

    clearForm();
    setTimeout(() => {
      setSuccessMessage(null);
    }, 8000);
  };

  // Simulates mailing the report to administracion@eunoia.edu.ar or similar
  const simulateEmailDispatch = (resident: Resident, professional: string, evaluationPeriod: string, isUpdate: boolean) => {
    setEmailStatus({
      active: true,
      message: "Estableciendo conexión TLS segura con el servidor de correo institucional Eunoia...",
      type: "loading"
    });

    setTimeout(() => {
      setEmailStatus({
        active: true,
        message: "Encriptando datos clínicos sensibles del residente y generando adjunto PDF unificado...",
        type: "loading"
      });
    }, 1200);

    setTimeout(() => {
      setEmailStatus({
        active: true,
        message: `¡Correo electrónico de informe enviado con éxito a admision@eunoia.com.ar! El servidor lo derivó automáticamente para su impresión física y resguardo en legajo papel.`,
        type: "success"
      });
    }, 2800);

    setTimeout(() => {
      setEmailStatus(null);
    }, 8000);
  };

  return (
    <div className="space-y-6" id="form-profesional-root">
      {/* Intro Warning / Guide */}
      <div className="bg-cyan-950/45 border-l-4 border-cyan-400 p-4 rounded-r-xl shadow-sm flex items-start gap-3 border border-y-cyan-500/20 border-r-cyan-500/20" id="warning-box">
        <Shield className="text-cyan-400 mt-0.5 shrink-0" size={18} />
        <div>
          <h4 className="text-xs font-bold text-cyan-200 uppercase tracking-wide">Ficha Unificada de Evolución de Salud Mental</h4>
          <p className="text-xs text-slate-300 mt-1">
            Esta plantilla unifica la carga de evolución clínica para residentes de <strong>Eunoia</strong>. Al completar los campos de período, fecha e informe, la plataforma lo guarda en la base de datos local de manera segura y lo envía de inmediato a la cola de la impresora institucional.
          </p>
        </div>
      </div>

      {/* Editing State Header */}
      {editingReport && (
        <div className="bg-amber-950/40 border border-amber-500/30 p-4 rounded-xl flex items-center justify-between shadow-xs" id="edit-state-bar">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-amber-500 text-slate-950 rounded-lg">
              <Edit3 size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-300">Modo de Edición Activo</p>
              <p className="text-3xs text-amber-400/90">Modificando informe de <strong>{editingReport.residentName} {editingReport.residentSurname}</strong> ({editingReport.period})</p>
            </div>
          </div>
          <button 
            onClick={onCancelEdit}
            className="text-xs text-amber-300 hover:text-amber-100 font-bold flex items-center gap-1 bg-amber-950/50 hover:bg-amber-900/65 px-3 py-1.5 rounded-lg border border-amber-800/40 transition-all cursor-pointer"
          >
            <XCircle size={14} />
            Cancelar Edición
          </button>
        </div>
      )}

      {/* Real-time SMTP Status Modal */}
      {emailStatus && (
        <div className="bg-slate-900 text-white p-4 rounded-xl shadow-lg flex items-start gap-3 border border-cyan-500/30 animate-fade-in" id="email-status-modal">
          {emailStatus.type === "loading" ? (
            <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mt-1"></div>
          ) : (
            <CheckCircle2 className="text-emerald-400 mt-0.5" size={18} />
          )}
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-450">Eunoia Mailer & Print Service</p>
            <p className="text-xs mt-1 text-slate-200">{emailStatus.message}</p>
          </div>
        </div>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="bg-emerald-950/40 border-l-4 border-emerald-400 p-4 rounded-r-xl shadow-xs border border-y-emerald-500/20 border-r-emerald-500/20 flex items-start gap-3 animate-fade-in" id="success-alert">
          <CheckCircle2 className="text-emerald-400 mt-0.5 shrink-0" size={20} />
          <div>
            <h4 className="text-xs font-bold text-emerald-300">¡Sincronización Completada!</h4>
            <p className="text-xs text-slate-300 mt-1">{successMessage}</p>
          </div>
        </div>
      )}

      <div className="bg-slate-900 rounded-xl border border-slate-800/80 shadow-md divide-y divide-slate-800/80 overflow-hidden" id="evolution-form">
        
        {/* Section 1: Profesional & Período */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/30 flex items-center justify-center text-xs font-bold">1</span>
            <h3 className="font-bold text-white text-sm">Datos del Profesional y Período</h3>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Profesional Firmante</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input
                  type="text"
                  required
                  placeholder="Ej. Lic. Valeria Díaz"
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  disabled={currentUser?.role === "terapeuta"}
                  className="w-full pl-9 pr-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 transition-all placeholder:text-slate-600 disabled:bg-slate-950/40 disabled:text-slate-500"
                  id="prof-name-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Especialidad / Área</label>
              <select
                value={profSpecialty}
                onChange={(e) => setProfSpecialty(e.target.value)}
                disabled={currentUser?.role === "terapeuta"}
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 transition-all disabled:bg-slate-950/40 disabled:text-slate-500"
                id="prof-specialty-select"
              >
                {SPECIALTIES.map((spec) => (
                  <option key={spec} value={spec} className="bg-slate-900 text-white">{spec}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Sección de Historia Clínica</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 transition-all font-semibold"
                id="report-category-select"
              >
                <option value="evolucion" className="bg-slate-900 text-white">Evolución Interdisciplinaria</option>
                <option value="consentimiento" className="bg-slate-900 text-white">Consentimiento Informado (Art. 7 Ley 26529)</option>
                <option value="indicaciones" className="bg-slate-900 text-white">Hoja de Indicaciones Médicas</option>
                <option value="enfermeria" className="bg-slate-900 text-white">Planilla de Enfermería</option>
                <option value="quirurgico" className="bg-slate-900 text-white">Protocolo Quirúrgico</option>
                <option value="dietaria" className="bg-slate-900 text-white">Prescripción Dietaria</option>
                <option value="vacunacion" className="bg-slate-900 text-white">Certificado de Vacunación</option>
                <option value="estudios" className="bg-slate-900 text-white">Estudios y Prácticas (Realizadas, Rechazadas o Abandonadas)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1">
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Período de Mes</label>
                <select
                  required
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 transition-all font-medium"
                  id="period-select"
                >
                  <option value="" className="bg-slate-900 text-slate-400">Seleccionar Mes...</option>
                  {[
                    "Enero 2026", "Febrero 2026", "Marzo 2026", "Abril 2026", "Mayo 2026", "Junio 2026", "Julio 2026", "Agosto 2026", "Septiembre 2026", "Octubre 2026", "Noviembre 2026", "Diciembre 2026",
                    "Enero 2025", "Febrero 2025", "Marzo 2025", "Abril 2025", "Mayo 2025", "Junio 2025", "Julio 2025", "Agosto 2025", "Septiembre 2025", "Octubre 2025", "Noviembre 2025", "Diciembre 2025",
                    "Enero 2027", "Febrero 2027", "Marzo 2027", "Abril 2027", "Mayo 2027", "Junio 2027", "Julio 2027", "Agosto 2027", "Septiembre 2027", "Octubre 2027", "Noviembre 2027", "Diciembre 2027"
                  ].map((m) => (
                    <option key={m} value={m} className="bg-slate-900 text-white">{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Fecha de Registro</label>
                <input
                  type="date"
                  required
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 transition-all font-medium"
                  id="report-date-input"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Residente */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/30 flex items-center justify-center text-xs font-bold">2</span>
              <h3 className="font-bold text-white text-sm">Residente Asociado</h3>
            </div>
            
            <button
              type="button"
              onClick={() => setShowNewResidentForm(!showNewResidentForm)}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 bg-cyan-950/40 border border-cyan-500/30 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
              id="toggle-new-resident-btn"
            >
              <Plus size={14} />
              {showNewResidentForm ? "Cancelar Carga Nuevo" : "Cargar Nuevo Residente"}
            </button>
          </div>

          {showNewResidentForm ? (
            <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 space-y-3 animate-fade-in" id="new-resident-subform">
              <p className="text-xs font-bold text-cyan-400">Registrar Residente de Forma Rápida en el Sistema</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-2xs font-semibold text-slate-400 uppercase">Nombre</label>
                  <input
                    type="text"
                    value={newResidentName}
                    onChange={(e) => setNewResidentName(e.target.value)}
                    placeholder="Ej. Sofía"
                    className="w-full mt-1 px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-slate-400 uppercase">Apellido</label>
                  <input
                    type="text"
                    value={newResidentSurname}
                    onChange={(e) => setNewResidentSurname(e.target.value)}
                    placeholder="Ej. González"
                    className="w-full mt-1 px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-slate-400 uppercase">DNI</label>
                  <input
                    type="text"
                    value={newResidentDni}
                    onChange={(e) => setNewResidentDni(e.target.value)}
                    placeholder="Ej. 44.234.567"
                    className="w-full mt-1 px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-slate-400 uppercase">Fecha Nacimiento</label>
                  <input
                    type="date"
                    value={newResidentBirthDate}
                    onChange={(e) => setNewResidentBirthDate(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-2xs font-semibold text-slate-400 uppercase">Diagnóstico / Motivo de Consulta o Intervención</label>
                  <input
                    type="text"
                    value={newResidentDiagnostic}
                    onChange={(e) => setNewResidentDiagnostic(e.target.value)}
                    placeholder="Ej. Trastorno de Ansiedad Generalizada con desregulación emocional"
                    className="w-full mt-1 px-3 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewResidentForm(false)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-300 text-xs rounded-lg hover:bg-slate-700 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleCreateResident}
                  disabled={!newResidentName || !newResidentSurname}
                  className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs rounded-lg disabled:opacity-40 transition-all font-black"
                >
                  Guardar Residente
                </button>
              </div>
            </div>
          ) : (
            <div className="relative">
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wide mb-1">Buscar Residente por Nombre, Apellido o DNI</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder="Escriba para buscar en el padrón predictivo de residentes de Eunoia..."
                  value={residentSearch}
                  onChange={(e) => {
                    setResidentSearch(e.target.value);
                    setShowResidentDropdown(true);
                    if (!e.target.value) setSelectedResidentId("");
                  }}
                  onFocus={() => setShowResidentDropdown(true)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/70 text-white focus:outline-hidden focus:border-cyan-400 transition-all font-medium placeholder:text-slate-600"
                  id="resident-search-input"
                />
              </div>

              {showResidentDropdown && residentSearch && (
                <div className="absolute z-30 w-full mt-1 bg-slate-900 border border-slate-800 rounded-lg shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-800/60">
                  {filteredResidents.length > 0 ? (
                    filteredResidents.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleSelectResident(r)}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-950 text-xs transition-all flex items-center justify-between"
                      >
                        <div>
                          <p className="font-bold text-slate-200">{r.name} {r.surname}</p>
                          <p className="text-3xs text-slate-450 truncate max-w-[280px]">{r.diagnostic || "Sin historial clínico especificado"}</p>
                        </div>
                        {r.dni && <span className="text-3xs bg-slate-850 px-2 py-0.5 rounded border border-slate-800 text-cyan-400 font-medium">DNI: {r.dni}</span>}
                      </button>
                    ))
                  ) : (
                    <div className="p-3 text-center text-xs text-slate-400">
                      No se encontraron residentes con ese nombre. 
                      <button 
                        type="button"
                        onClick={() => setShowNewResidentForm(true)}
                        className="text-cyan-400 font-bold underline ml-1 cursor-pointer"
                      >
                        Crear nuevo residente
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 3: Informe de Evolución */}
        <div className="p-4 sm:p-5 space-y-4">
          
          {/* BUSCADOR PREDICTIVO OBLIGATORIO DE DIAGNÓSTICOS INTEROPERABLES (CIE-10-AR & SNOMED-CT) */}
          <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 space-y-4" id="interoperability-container">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
              <div className="flex items-center gap-1.5">
                <Shield className="text-teal-400" size={15} />
                <span className="text-[10px] font-black text-teal-400 uppercase tracking-widest">Estándar Interoperable Nacional (Ley 26.529 & CIE-10)</span>
              </div>
              <div className="flex items-center gap-1 bg-teal-950/60 border border-teal-500/30 px-2 py-0.5 rounded text-[9px] font-black text-teal-400 uppercase">
                <CheckCircle2 size={10} />
                <span>JSON Schema Validado</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Buscador predictivo */}
              <div className="lg:col-span-6 relative">
                <label className="block text-3xs font-black text-slate-400 uppercase tracking-wider mb-1">
                  Buscador Oficial de Diagnóstico Clínico (CIE-10 & SNOMED-CT) *
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                  <input
                    type="text"
                    placeholder="Escriba código o palabra (ej: F41.1, ansiedad, autismo, trastorno)..."
                    value={diagSearchText}
                    onChange={(e) => {
                      setDiagSearchText(e.target.value);
                      setShowDiagDropdown(true);
                      if (!e.target.value) {
                        setSelectedDiagnosis(null);
                      }
                    }}
                    onFocus={() => setShowDiagDropdown(true)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400 transition-all font-medium placeholder:text-slate-600"
                    id="diagnosis-search-input"
                  />
                  {selectedDiagnosis && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDiagnosis(null);
                        setDiagSearchText("");
                      }}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                    >
                      <XCircle size={14} />
                    </button>
                  )}
                </div>

                {showDiagDropdown && diagSearchText && (
                  <div className="absolute z-40 w-full mt-1 bg-slate-900 border border-slate-800 rounded-lg shadow-2xl max-h-56 overflow-y-auto divide-y divide-slate-800/60">
                    {CLINICAL_COGNITIVE_CATALOG.filter(diag => 
                      diag.cie10Code.toLowerCase().includes(diagSearchText.toLowerCase()) ||
                      diag.cie10Text.toLowerCase().includes(diagSearchText.toLowerCase()) ||
                      diag.snomedCode.toLowerCase().includes(diagSearchText.toLowerCase()) ||
                      diag.snomedText.toLowerCase().includes(diagSearchText.toLowerCase())
                    ).length > 0 ? (
                      CLINICAL_COGNITIVE_CATALOG.filter(diag => 
                        diag.cie10Code.toLowerCase().includes(diagSearchText.toLowerCase()) ||
                        diag.cie10Text.toLowerCase().includes(diagSearchText.toLowerCase()) ||
                        diag.snomedCode.toLowerCase().includes(diagSearchText.toLowerCase()) ||
                        diag.snomedText.toLowerCase().includes(diagSearchText.toLowerCase())
                      ).map((diag) => (
                        <button
                          key={diag.cie10Code}
                          type="button"
                          onClick={() => {
                            setSelectedDiagnosis(diag);
                            setDiagSearchText(`${diag.cie10Code} - ${diag.cie10Text}`);
                            setShowDiagDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-slate-950 text-xs transition-all flex items-start gap-2"
                        >
                          <span className="bg-slate-800 text-cyan-400 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold mt-0.5 shrink-0">
                            {diag.cie10Code}
                          </span>
                          <div>
                            <p className="font-bold text-slate-200 text-2xs leading-snug">{diag.cie10Text}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">SNOMED-CT: <strong>{diag.snomedCode}</strong> — {diag.snomedText}</p>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-500">
                        No se encontraron coincidencias en el catálogo oficial de interoperabilidad.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Estado clínico */}
              <div className="lg:col-span-3">
                <label className="block text-3xs font-black text-slate-400 uppercase tracking-wider mb-1">
                  Estado Clínico (FHIR)
                </label>
                <select
                  value={clinicalStatus}
                  onChange={(e) => setClinicalStatus(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400 transition-all font-bold"
                  id="clinical-status-select"
                >
                  <option value="active">Activo (En curso)</option>
                  <option value="recurrence">Recurrencia</option>
                  <option value="relapse">Recaída</option>
                  <option value="remission">Remisión</option>
                  <option value="resolved">Resuelto / Alta Clínica</option>
                </select>
              </div>

              {/* Estado de verificación */}
              <div className="lg:col-span-3">
                <label className="block text-3xs font-black text-slate-400 uppercase tracking-wider mb-1">
                  Confirmación (FHIR)
                </label>
                <select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-900 text-white focus:outline-hidden focus:border-cyan-400 transition-all font-bold"
                  id="verification-status-select"
                >
                  <option value="confirmed">Confirmado Clínicamente</option>
                  <option value="provisional">Provisional / Bajo Estudio</option>
                  <option value="differential">Diferencial</option>
                  <option value="unconfirmed">No Confirmado</option>
                  <option value="refuted">Refutado / Descartado</option>
                </select>
              </div>
            </div>

            {/* Muestra del diagnóstico codificado */}
            {selectedDiagnosis ? (
              <div className="bg-slate-900/80 p-3 rounded-lg border border-teal-500/20 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs animate-fade-in">
                <div>
                  <p className="text-3xs text-slate-500 font-bold uppercase tracking-wider mb-1">Clasificación Internacional de Enfermedades (CIE-10)</p>
                  <div className="flex items-center gap-2">
                    <span className="bg-teal-950 text-teal-400 border border-teal-500/30 px-2 py-0.5 rounded text-xs font-mono font-black">
                      {selectedDiagnosis.cie10Code}
                    </span>
                    <span className="text-slate-200 font-bold text-2xs">{selectedDiagnosis.cie10Text}</span>
                  </div>
                </div>
                <div>
                  <p className="text-3xs text-slate-500 font-bold uppercase tracking-wider mb-1">Terminología Clínica SNOMED-CT</p>
                  <div className="flex items-center gap-2">
                    <span className="bg-cyan-950 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded text-xs font-mono font-black">
                      {selectedDiagnosis.snomedCode}
                    </span>
                    <span className="text-slate-200 font-bold text-2xs">{selectedDiagnosis.snomedText}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/30 p-3 rounded-lg border border-dashed border-slate-800 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5 font-medium">
                <ShieldAlert size={14} className="text-amber-500 shrink-0" />
                <span>Debe utilizar el buscador de arriba para asociar un diagnóstico codificado compatible con CIE-10/SNOMED-CT. Este campo es obligatorio.</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-800/40">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/30 flex items-center justify-center text-xs font-bold">3</span>
              <h3 className="font-bold text-white text-sm">Espacio para Redactar Informe de Evolución</h3>
            </div>

            {/* Microphone dictation widget */}
            <div className="flex items-center gap-1.5" id="speech-control-container">
              <button
                type="button"
                onClick={toggleListening}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-3xs font-bold uppercase tracking-wider border cursor-pointer transition-all ${
                  isListening 
                    ? "bg-red-950/70 text-red-400 border-red-500/50 animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.2)]" 
                    : speechSupported === false
                      ? "bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-850 hover:text-slate-300"
                      : "bg-slate-950/50 text-cyan-400 border-cyan-500/40 hover:bg-slate-900/50 hover:border-cyan-400"
                }`}
                title={isListening ? "Detener dictado por voz" : "Iniciar dictado por voz (Se transcribirá a texto)"}
                id="dictation-mic-button"
              >
                {isListening ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block mr-1"></span>
                    <MicOff size={11} className="text-red-400" />
                    <span>Detener Dictado</span>
                  </>
                ) : (
                  <>
                    <Mic size={11} className={speechSupported === false ? "text-slate-400" : "text-cyan-400"} />
                    <span>Dictar Informe con Voz {speechSupported === false && "⚠️"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowVoiceHelp(true)}
                className="p-1.5 bg-slate-950/50 hover:bg-slate-900 border border-slate-850 rounded-xl text-slate-400 hover:text-slate-300 transition-all cursor-pointer flex items-center justify-center"
                title="Ver instrucciones y ayuda de dictado por voz"
                id="dictation-help-btn"
              >
                <HelpCircle size={12} />
              </button>
            </div>
          </div>

          <div>
            {isListening && (
              <div className="mb-2.5 p-3 bg-red-950/20 border border-red-500/20 rounded-xl text-3xs text-red-300 flex flex-col gap-2 animate-fade-in shadow-[0_0_15px_rgba(239,68,68,0.05)]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0"></span>
                  <p className="font-bold">Grabación de Voz Activa. Hable con tranquilidad...</p>
                </div>
                
                <div className="p-2.5 bg-slate-950/50 rounded-lg border border-slate-850/80 text-slate-300 leading-relaxed font-sans max-h-32 overflow-y-auto">
                  <span className="text-[9px] text-cyan-400 font-bold uppercase not-italic block mb-1 tracking-wider">Texto transcribiéndose:</span>
                  {sessionTranscript || interimText ? (
                    <p className="whitespace-pre-wrap">
                      <span className="text-white font-medium">{sessionTranscript}</span>
                      {interimText && (
                        <span className="text-slate-400 italic"> {interimText}</span>
                      )}
                    </p>
                  ) : (
                    <span className="text-slate-500 italic">Comience a hablar y su voz aparecerá aquí en tiempo real...</span>
                  )}
                </div>
                
                <p className="text-[10px] text-slate-400 leading-normal font-medium bg-slate-950/20 px-2 py-1.5 rounded border border-slate-850/40">
                  💡 <strong>¿Cuándo se escribe en el informe?</strong> Al hacer clic en <strong>"Detener Dictado"</strong>, todo el texto transcribido arriba se insertará ordenadamente en el cuadro de texto de abajo.
                </p>
              </div>
            )}
            <textarea
              required
              rows={10}
              placeholder="Describa aquí de forma clara y profesional la evolución del residente durante este período. Detalle sus avances emocionales, cognitivos, conductuales, respuesta a talleres, adaptaciones sugeridas o cualquier novedad clínica o familiar relevante..."
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-hidden focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10 transition-all font-sans leading-relaxed placeholder:text-slate-400"
              id="report-observations-textarea"
            />
            <p className="text-3xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
              <AlertCircle size={10} className="text-cyan-500" />
              Los informes quedan guardados en el legajo histórico unificado de Eunoia y pueden ser editados en cualquier momento por el emisor. Puede usar el botón de arriba para hablar y dictar en lugar de escribir.
            </p>
          </div>
        </div>

        {/* Section 4: Adjuntar Archivos Complementarios */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/30 flex items-center justify-center text-xs font-bold">4</span>
            <h3 className="font-bold text-white text-sm">Adjuntos Complementarios (Opcional)</h3>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
              isDragging 
                ? "border-cyan-400 bg-cyan-950/30" 
                : "border-slate-800 bg-slate-950/30 hover:bg-slate-950/50 hover:border-cyan-500/30"
            }`}
            id="drag-and-drop-zone"
          >
            <input
              type="file"
              ref={fileInputRef}
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
            <UploadCloud className="text-cyan-400/70 mb-2" size={32} />
            <p className="text-xs font-bold text-slate-300">Arrastra archivos aquí o haz clic para subir</p>
            <p className="text-3xs text-slate-500 mt-1">Soporta PDF, Word, imágenes de fichas de talleres o planillas clínicas (máx. 10MB)</p>
          </div>

          {/* Attachments list */}
          {attachments.length > 0 && (
            <div className="space-y-1.5 pt-2" id="attachments-list">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Archivos Cargados:</p>
              {attachments.map((file, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs">
                  <div className="flex items-center gap-2">
                    <FileText className="text-cyan-400" size={16} />
                    <div>
                      <p className="font-bold text-slate-200">{file.name}</p>
                      <p className="text-3xs text-slate-500">{file.size} • {file.type}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeAttachment(idx); }}
                    className="text-slate-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-900 cursor-pointer transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-950/30" id="form-actions">
          <p className="text-[10px] text-slate-500 leading-relaxed max-w-md">
            Al registrar el informe, el sistema local de Eunoia actualiza el legajo clínico y lo deriva en cola automatizada hacia la impresora física de la oficina institucional.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {/* Button 1: Dispatch to Institutional Email & Print */}
            <button
              type="button"
              onClick={() => handleSubmitReport("email")}
              className="w-full sm:w-auto px-4 py-2 bg-slate-950 hover:bg-slate-900 text-cyan-400 border border-cyan-500/30 shadow-[0_0_8px_rgba(34,211,238,0.08)] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
              id="send-email-print-btn"
            >
              <Mail size={14} />
              Enviar por Mail e Imprimir
            </button>

            {/* Button 2: Standard Submition + Instant printing queue entry */}
            <button
              type="button"
              onClick={() => handleSubmitReport("standard")}
              className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_12px_rgba(34,211,238,0.18)]"
              id="submit-report-btn"
            >
              {editingReport ? <Edit3 size={14} /> : <Printer size={14} />}
              {editingReport ? "Guardar Modificaciones" : "Subir y Enviar a Imprenta"}
            </button>
          </div>
        </div>
      </div>

      {/* VOICE DICTATION HELP MODAL */}
      {showVoiceHelp && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="voice-help-modal">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-cyan-950 text-cyan-400 border border-cyan-500/20 rounded-xl">
                  <Mic size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Ayuda de Dictado por Voz</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">Soporte de Transcripción de Eunoia</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVoiceHelp(false)}
                className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-350 leading-relaxed">
              <div className="bg-amber-950/30 border border-amber-500/20 rounded-xl p-3 text-amber-300 text-3xs flex items-start gap-2.5">
                <AlertCircle className="shrink-0 mt-0.5" size={14} />
                <div>
                  <p className="font-bold">¿Por qué no responde o no aparece en mi celular?</p>
                  <p className="mt-1 text-slate-400 leading-normal">
                    Los celulares y navegadores bloquean el acceso al micrófono cuando la aplicación se visualiza en un cuadro de vista previa (como el panel lateral de AI Studio) o cuando se abre desde un enlace dentro de WhatsApp o correos.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="font-bold text-slate-200">Soluciones recomendadas para dictar:</p>
                
                {/* Solución 1 */}
                <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-850 space-y-1">
                  <p className="font-bold text-cyan-400 text-3xs flex items-center gap-1">
                    📱 Método 1: Micrófono del Teclado (Recomendado para Celulares)
                  </p>
                  <p className="text-3xs text-slate-400 leading-normal">
                    Toque el cuadro de texto donde escribe el informe. En su teclado móvil aparecerá un <strong>icono de micrófono</strong> (en Android está arriba a la derecha del teclado; en iPhone está abajo a la derecha). Tóquelo y hable: su propio celular escribirá todo automáticamente con la máxima precisión, ¡sin configurar nada en el navegador!
                  </p>
                </div>

                {/* Solución 2 */}
                <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-850 space-y-2">
                  <p className="font-bold text-cyan-400 text-3xs flex items-center gap-1">
                    🌐 Método 2: Abrir en Navegador Real (Chrome o Safari)
                  </p>
                  <p className="text-3xs text-slate-400 leading-normal">
                    Copie el enlace de abajo y péguelo directamente en el navegador de su celular (<strong>Google Chrome</strong> en Android, o <strong>Safari</strong> en iPhone). Al abrirlo de forma directa, el botón de dictado de voz se activará y podrá usarlo sin trabas.
                  </p>
                  
                  <div className="flex gap-2 items-center mt-1">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.origin);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className="px-2.5 py-1.5 bg-cyan-950/40 hover:bg-cyan-950 text-cyan-400 border border-cyan-500/20 rounded-lg text-4xs font-bold transition-all cursor-pointer flex items-center gap-1"
                    >
                      {copiedLink ? "✓ Enlace Copiado" : "Copiar Enlace de Eunoia"}
                    </button>
                    <a
                      href={window.location.origin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg text-4xs font-bold transition-all flex items-center gap-1"
                    >
                      <ExternalLink size={10} />
                      Abrir en Pestaña Nueva
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowVoiceHelp(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. RECENT SUBMISSIONS BY THIS PROFESSIONAL */}
      {currentUser && (
        <div className="bg-slate-900 rounded-xl border border-slate-800/80 p-5 mt-6 print:hidden" id="recent-submissions">
          <div className="border-b border-slate-800 pb-3 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Printer className="text-cyan-400" size={18} />
              <h3 className="font-bold text-white text-sm">Mis Cargas Recientes</h3>
            </div>
            <span className="text-3xs text-slate-500 font-bold uppercase tracking-wider">Historial de mi Sesión</span>
          </div>

          {reports.filter(r => r.professionalName === currentUser.fullName).length === 0 ? (
            <p className="text-xs text-slate-500 italic text-center py-4">No has registrado evoluciones en este período de forma remota aún.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-slate-300">
                <thead className="text-3xs text-slate-400 uppercase tracking-wider bg-slate-950/40 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Residente</th>
                    <th className="py-3 px-4">Período</th>
                    <th className="py-3 px-4">Fecha Carga</th>
                    <th className="py-3 px-4 text-center">Estado Imprenta</th>
                    <th className="py-3 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {reports
                    .filter(r => r.professionalName === currentUser.fullName)
                    .sort((a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime())
                    .slice(0, 5)
                    .map((r) => (
                      <tr key={r.id} className="hover:bg-slate-950/30 transition-colors">
                        <td className="py-3 px-4 font-bold text-white">{r.residentName} {r.residentSurname}</td>
                        <td className="py-3 px-4 font-semibold text-slate-400">{r.period}</td>
                        <td className="py-3 px-4 text-slate-500">{r.date}</td>
                        <td className="py-3 px-4 text-center">
                          {r.printedStatus === "printed" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-4xs font-bold bg-emerald-950/40 text-emerald-400 border border-emerald-500/20">
                              Impreso
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-4xs font-bold bg-amber-950/40 text-amber-400 border border-amber-500/20">
                              Pendiente
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setPrintSingleReport(r);
                              setTimeout(() => {
                                window.print();
                              }, 350);
                            }}
                            className="px-2.5 py-1 bg-cyan-950/50 hover:bg-cyan-900/40 text-cyan-400 border border-cyan-500/30 hover:border-cyan-400/50 rounded-lg text-3xs font-extrabold cursor-pointer transition-all flex items-center gap-1 ml-auto"
                            title="Re-imprimir planilla formal de evolución"
                          >
                            <Printer size={10} />
                            Imprimir Planilla
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. PRINT-ONLY SINGLE PLANILLA CONTAINER (Invisible in screen, visible in @media print) */}
      {printSingleReport && (
        <div className="hidden print:block bg-white text-black font-sans w-full leading-normal p-4" id="print-single-report-container">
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
                  <strong className="text-sm uppercase font-black text-black">
                    {residents.find(r => r.id === printSingleReport.residentId)?.name || printSingleReport.residentName} {residents.find(r => r.id === printSingleReport.residentId)?.surname || printSingleReport.residentSurname}
                  </strong>
                </div>
                <div className="col-span-4 p-3">
                  <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">DNI</span>
                  <strong className="text-sm font-black text-black">
                    {residents.find(r => r.id === printSingleReport.residentId)?.dni || printSingleReport.residentId || "N/A"}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-12 border-b border-black">
                <div className="col-span-6 p-3 border-r border-black">
                  <span className="block text-[8px] font-black text-gray-500 uppercase tracking-wider">FECHA DE NACIMIENTO</span>
                  <strong className="text-xs font-bold text-black">
                    {residents.find(r => r.id === printSingleReport.residentId)?.birthDate || "N/A"}
                  </strong>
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
                  <strong className="text-[11px] font-semibold text-gray-800">
                    {residents.find(r => r.id === printSingleReport.residentId)?.diagnostic || "Sin especificar"}
                  </strong>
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
        </div>
      )}
    </div>
  );
}
