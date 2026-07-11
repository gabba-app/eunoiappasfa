import React, { useState } from "react";
import { EvolutionReport } from "../types";
import { 
  Printer, CheckCircle2, AlertCircle, Copy, Check, Terminal, Play, 
  HelpCircle, RefreshCw, FileText, Settings, DownloadCloud
} from "lucide-react";

interface PrintStationProps {
  reports: EvolutionReport[];
  onMarkAsPrinted: (reportId: string) => void;
}

export default function PrintStation({ reports, onMarkAsPrinted }: PrintStationProps) {
  const [copiedScript, setCopiedScript] = useState<string | null>(null);
  const [activeSnippetTab, setActiveSnippetTab] = useState<"python" | "powershell" | "manual">("python");

  const printApiKey = (import.meta as any).env?.VITE_EUNOIA_PRINT_API_KEY || "eunoia_print_secret_key_2026";

  const pendingReports = reports.filter(r => r.printedStatus === "pending");
  const printedReports = reports.filter(r => r.printedStatus === "printed").slice(0, 10);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedScript(id);
    setTimeout(() => setCopiedScript(null), 2500);
  };

  // Generate python printing script tailored to Eunoia
  const pythonScript = `import time
import requests
import os
import tempfile
import subprocess

# Configuración de Eunoia Print Server
SERVER_URL = "${window.location.origin}" # Detecta automáticamente esta url
POLL_INTERVAL_SECONDS = 15
PRINTER_NAME = "IMPRESORA_SECRETARIA_EUNOIA" # Reemplazar por el nombre real de tu impresora
API_KEY = "${printApiKey}" # Credencial de seguridad de impresión

print("=== INICIANDO AGENTE DE IMPRESIÓN AUTOMÁTICA EUNOIA ===")
print(f"Conectado a: {SERVER_URL}")
print(f"Buscando informes cada {POLL_INTERVAL_SECONDS} segundos...")

while True:
    try:
        # 1. Consultar si hay evoluciones pendientes en la base de datos de Eunoia
        headers = {"X-API-Key": API_KEY}
        response = requests.get(f"{SERVER_URL}/api/pending-prints", headers=headers)
        if response.status_code == 200:
            pending_jobs = response.json()
            
            for job in pending_jobs:
                report_id = job['id']
                resident = f"{job['residentName']} {job['residentSurname']}"
                prof = f"{job['professionalName']} ({job['professionalSpecialty']})"
                text = job['observations']
                
                print(f"\\n[NUEVO INFORME EN COLA] Residente: {resident} | Profesional: {prof}")
                
                # 2. Generar el documento físico temporal para imprimir
                with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False, encoding='utf-8') as f:
                    f.write(f"====================================================\\n")
                    f.write(f"      EUNOIA CONCORDIA - CENTRO DE SALUD MENTAL     \\n")
                    f.write(f"     Legajo Clinico Evolutivo Sincronizado Local     \\n")
                    f.write(f"====================================================\\n\\n")
                    f.write(f"RESIDENTE: {resident}\\n")
                    f.write(f"FECHA REGISTRO: {job['date']}\\n")
                    f.write(f"PERIODO: {job['period']}\\n")
                    f.write(f"PROFESIONAL: {prof}\\n\\n")
                    f.write(f"OBSERVACIONES CLINICAS:\\n")
                    f.write(f"----------------------------------------------------\\n")
                    f.write(f"{text}\\n\\n")
                    f.write(f"----------------------------------------------------\\n")
                    f.write(f"Impreso via Agente Automatico Eunoia - {time.strftime('%d/%m/%Y %H:%M:%S')}\\n")
                    temp_path = f.name
                
                # 3. Comando nativo de Windows / Linux para enviar directo a la impresora física
                print(f"Mandando documento a la impresora {PRINTER_NAME}...")
                if os.name == 'nt': # Windows
                    subprocess.run(['notepad.exe', '/p', temp_path], shell=True)
                else: # Linux/Mac
                    subprocess.run(['lpr', '-P', PRINTER_NAME, temp_path])
                
                # 4. Informar a la plataforma Eunoia en la nube que el reporte fue impreso con éxito
                confirm_resp = requests.post(f"{SERVER_URL}/api/mark-printed/{report_id}", headers=headers)
                if confirm_resp.status_code == 200:
                    print(f"-> Confirmado: Estado actualizado a IMPRESO en secretaria.")
                
                # Limpiar temporal
                try:
                    os.unlink(temp_path)
                except:
                    pass
                    
    except Exception as e:
        print(f"Error de red o de comunicación: {e}. Reintentando en la próxima vuelta...")
        
    time.sleep(POLL_INTERVAL_SECONDS)`;

  // Generate PowerShell printing script
  const powerShellScript = `# Configuración Eunoia
$SERVER_URL = "${window.location.origin}"
$INTERVALO = 15
$API_KEY = "${printApiKey}"

Write-Host "=== AGENTE DE IMPRESIÓN PS EUNOIA ===" -ForegroundColor Green
Write-Host "Escuchando informes en: $SERVER_URL"

$headers = @{ "X-API-Key" = $API_KEY }

while ($true) {
    try {
        $pending = Invoke-RestMethod -Uri "$SERVER_URL/api/pending-prints" -Method Get -Headers $headers
        foreach ($job in $pending) {
            $id = $job.id
            $residente = "$($job.residentName) $($job.residentSurname)"
            $prof = "$($job.professionalName) ($($job.professionalSpecialty))"
            $text = $job.observations
            
            Write-Host "Imprimiendo legajo de: $residente" -ForegroundColor Yellow
            
            # Crear archivo temporal estructurado
            $path = Join-Path $env:TEMP "eunoia_print_$id.txt"
            $content = @"
====================================================
           EUNOIA - HOGAR Y CENTRO DE DÍA
     Legajo Clínico Evolutivo Sincronizado Local
====================================================

RESIDENTE: $residente
FECHA REGISTRO: $($job.date)
PERIODO: $($job.period)
PROFESIONAL: $prof

OBSERVACIONES CLINICAS:
----------------------------------------------------
$text

----------------------------------------------------
Impreso de forma unificada - $($job.date)
"@
            Set-Content -Path $path -Value $content -Encoding UTF8
            
            # Enviar a la impresora predeterminada de Windows
            Start-Process -FilePath "notepad.exe" -ArgumentList "/p $path" -WindowStyle Hidden -Wait
            
            # Marcar como impreso en la nube de Eunoia
            $confirm = Invoke-RestMethod -Uri "$SERVER_URL/api/mark-printed/$id" -Method Post -Headers $headers
            Write-Host "-> Confirmado e Impreso en Secretaria." -ForegroundColor Green
            Remove-Item $path -ErrorAction SilentlyContinue
        }
    } catch {
        Write-Host "Buscando servidor... $($_.Exception.Message)" -ForegroundColor Red
    }
    Start-Sleep -Seconds $INTERVALO
}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="print-station-root">
      
      {/* 1. Print queue state (Left Col) */}
      <div className="lg:col-span-5 space-y-4">
        
        {/* Status indicator card */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800/80 shadow-md space-y-4" id="printer-hardware-status">
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Printer className="text-cyan-400 animate-pulse" size={18} />
              Cola de Impresión Eunoia
            </h3>
            <span className="text-3xs bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
              ● Sistema Activo
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-amber-950/30 border border-amber-500/20 p-3 rounded-lg">
              <p className="text-xl font-extrabold text-amber-400">{pendingReports.length}</p>
              <p className="text-4xs text-amber-500 font-bold uppercase tracking-wider mt-1">Pendientes de Físico</p>
            </div>
            <div className="bg-emerald-950/30 border border-emerald-500/20 p-3 rounded-lg">
              <p className="text-xl font-extrabold text-emerald-400">{reports.filter(r => r.printedStatus === "printed").length}</p>
              <p className="text-4xs text-emerald-500 font-bold uppercase tracking-wider mt-1">Archivados en Papel</p>
            </div>
          </div>

          <div className="text-3xs text-slate-400 bg-slate-950/40 p-2.5 rounded-lg border border-slate-850 leading-relaxed">
            <strong>¿Cómo funciona?</strong> Cuando un terapeuta o psiquiatra sube una evolución desde su casa o consultorio, entra inmediatamente en esta lista. La computadora local de la secretaría de Eunoia la detecta y la imprime automáticamente.
          </div>
        </div>

        {/* List of pending prints */}
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800/80 shadow-md space-y-3" id="pending-queue-list">
          <h4 className="text-xs font-bold text-slate-200 flex items-center justify-between">
            <span>Fichas Médicas en Espera ({pendingReports.length})</span>
            <button 
              onClick={() => window.location.reload()}
              className="text-slate-500 hover:text-cyan-400 flex items-center gap-1 text-3xs font-medium cursor-pointer transition-all"
            >
              <RefreshCw size={10} /> Actualizar
            </button>
          </h4>

          <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
            {pendingReports.map((r) => (
              <div 
                key={r.id} 
                className="bg-slate-950/40 border border-slate-850 rounded-lg p-3 text-xs flex flex-col justify-between gap-2.5 transition-all hover:bg-slate-950"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-200">{r.residentName} {r.residentSurname}</p>
                    <span className="text-3xs bg-cyan-950 text-cyan-400 border border-cyan-500/20 font-bold px-1.5 py-0.5 rounded">
                      {r.professionalSpecialty}
                    </span>
                  </div>
                  <p className="text-4xs text-slate-500 mt-0.5">Firmante: <strong>{r.professionalName}</strong> • Período: {r.period}</p>
                  <p className="text-3xs text-slate-400 mt-2 line-clamp-2 italic">"{r.observations}"</p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-850 pt-2">
                  <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                    <AlertCircle size={11} className="text-amber-500" /> Esperando Agente local...
                  </span>
                  
                  {/* Manual printer trigger */}
                  <button
                    onClick={() => onMarkAsPrinted(r.id)}
                    className="text-3xs bg-slate-900 border border-cyan-500/30 hover:bg-cyan-550/10 hover:text-cyan-300 px-2.5 py-1 rounded-lg text-cyan-400 font-bold transition-all cursor-pointer"
                    title="Si ya se imprimió, márcalo para que desaparezca de la cola"
                  >
                    Marcar Impreso
                  </button>
                </div>
              </div>
            ))}

            {pendingReports.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-lg bg-slate-950/20">
                <CheckCircle2 className="mx-auto text-emerald-400 mb-1.5" size={20} />
                <p className="font-bold text-slate-300">¡Impresora al día!</p>
                <p className="text-3xs text-slate-500 mt-0.5">No hay evoluciones de salud mental en espera física.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recently printed history */}
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800/80 shadow-md" id="printed-history">
          <h4 className="text-xs font-bold text-slate-200 mb-3">Últimas 10 Impresiones Archivadas</h4>
          <div className="space-y-1.5 text-xs">
            {printedReports.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-2 hover:bg-slate-950 rounded-lg border border-slate-850/60">
                <div className="truncate max-w-[200px]">
                  <p className="font-bold text-slate-200 text-3xs truncate">{r.residentName} {r.residentSurname}</p>
                  <p className="text-4xs text-slate-500 truncate">{r.professionalSpecialty} • {r.professionalName}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[9px] bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                    <CheckCircle2 size={9} /> Archivada
                  </span>
                  <p className="text-[8px] text-slate-500 mt-0.5 font-medium">{r.date}</p>
                </div>
              </div>
            ))}
            {printedReports.length === 0 && (
              <p className="text-center text-3xs text-slate-500 py-3">No hay registros impresos en esta sesión.</p>
            )}
          </div>
        </div>

      </div>

      {/* 2. Automation Instructions (Right Col) */}
      <div className="lg:col-span-7 space-y-4">
        
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800/80 shadow-md space-y-4" id="local-automation-guide">
          <div className="space-y-1">
            <h3 className="font-bold text-white text-base flex items-center gap-1.5">
              <Terminal className="text-cyan-400" size={20} />
              ¿Cómo configurar la impresión física en Eunoia?
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sigue estos sencillos pasos para que la computadora que está físicamente conectada a la impresora en la oficina de Eunoia reciba los informes automáticamente de todos los profesionales y los mande a imprimir en papel térmico o común.
            </p>
          </div>

          {/* Steps list */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2" id="steps-row">
            <div className="p-3 bg-slate-950/30 rounded-lg border border-slate-850 text-xs">
              <div className="w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-bold flex items-center justify-center mb-2">1</div>
              <p className="font-bold text-slate-200">Copiar Código</p>
              <p className="text-3xs text-slate-500 mt-1">Elige abajo el lenguaje que prefieras (Python para estabilidad, PowerShell para Windows sin instalar nada).</p>
            </div>
            <div className="p-3 bg-slate-950/30 rounded-lg border border-slate-850 text-xs">
              <div className="w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-bold flex items-center justify-center mb-2">2</div>
              <p className="font-bold text-slate-200">Guardar Local</p>
              <p className="text-3xs text-slate-500 mt-1">Crea un archivo llamado <code>eunoia_impresora.py</code> o <code>eunoia.ps1</code> en el escritorio de la computadora receptora.</p>
            </div>
            <div className="p-3 bg-slate-950/30 rounded-lg border border-slate-850 text-xs">
              <div className="w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-bold flex items-center justify-center mb-2">3</div>
              <p className="font-bold text-slate-200">Ejecutar y Listo</p>
              <p className="text-3xs text-slate-500 mt-1">Dale doble clic o córrelo en segundo plano. Escuchará e imprimirá de manera constante.</p>
            </div>
          </div>

          {/* Script Generator Tabs */}
          <div className="border-t border-slate-800/80 pt-4" id="script-generator-box">
            <div className="flex border-b border-slate-800" id="script-tabs-header">
              <button
                onClick={() => setActiveSnippetTab("python")}
                className={`px-4 py-2 text-xs font-bold cursor-pointer transition-all border-b-2 ${
                  activeSnippetTab === "python" 
                    ? "border-cyan-400 text-cyan-400 font-extrabold" 
                    : "border-transparent text-slate-500 hover:text-slate-350"
                }`}
              >
                Opción A: Python (Recomendado)
              </button>
              <button
                onClick={() => setActiveSnippetTab("powershell")}
                className={`px-4 py-2 text-xs font-bold cursor-pointer transition-all border-b-2 ${
                  activeSnippetTab === "powershell" 
                    ? "border-cyan-400 text-cyan-400 font-extrabold" 
                    : "border-transparent text-slate-500 hover:text-slate-350"
                }`}
              >
                Opción B: PowerShell (Windows Directo)
              </button>
              <button
                onClick={() => setActiveSnippetTab("manual")}
                className={`px-4 py-2 text-xs font-bold cursor-pointer transition-all border-b-2 ${
                  activeSnippetTab === "manual" 
                    ? "border-cyan-400 text-cyan-400 font-extrabold" 
                    : "border-transparent text-slate-500 hover:text-slate-350"
                }`}
              >
                Opción C: Explicación y Flag
              </button>
            </div>

            <div className="mt-3" id="script-tab-content">
              {activeSnippetTab === "python" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-3xs text-slate-500 font-semibold">Requiere tener instalado Python 3. Instalar dependencias con: <code>pip install requests</code></p>
                    <button
                      onClick={() => handleCopy(pythonScript, "py")}
                      className="px-2 py-1 text-3xs border border-cyan-500/30 bg-slate-950 text-cyan-400 hover:text-cyan-300 rounded-lg flex items-center gap-1 font-bold cursor-pointer"
                    >
                      {copiedScript === "py" ? <Check className="text-emerald-400" size={12} /> : <Copy size={12} />}
                      {copiedScript === "py" ? "Copiado!" : "Copiar Script"}
                    </button>
                  </div>
                  <pre className="p-3.5 bg-slate-950 text-slate-300 rounded-lg text-3xs font-mono overflow-x-auto max-h-72 leading-relaxed whitespace-pre select-all border border-slate-850">
                    {pythonScript}
                  </pre>
                </div>
              )}

              {activeSnippetTab === "powershell" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-3xs text-slate-500 font-semibold">Funciona nativo en cualquier PC con Windows 10/11 sin instalar nada.</p>
                    <button
                      onClick={() => handleCopy(powerShellScript, "ps")}
                      className="px-2 py-1 text-3xs border border-cyan-500/30 bg-slate-950 text-cyan-400 hover:text-cyan-300 rounded-lg flex items-center gap-1 font-bold cursor-pointer"
                    >
                      {copiedScript === "ps" ? <Check className="text-emerald-400" size={12} /> : <Copy size={12} />}
                      {copiedScript === "ps" ? "Copiado!" : "Copiar Script"}
                    </button>
                  </div>
                  <pre className="p-3.5 bg-slate-950 text-slate-300 rounded-lg text-3xs font-mono overflow-x-auto max-h-72 leading-relaxed whitespace-pre select-all border border-slate-850">
                    {powerShellScript}
                  </pre>
                </div>
              )}

              {activeSnippetTab === "manual" && (
                <div className="space-y-4 text-xs text-slate-300 leading-relaxed bg-slate-950/40 p-4 rounded-xl border border-slate-850">
                  <h5 className="font-bold text-white">¿Qué es el Flag de Impresión y cómo interactúan las computadoras?</h5>
                  <p>
                    El <strong>Flag de Impresión</strong> es una etiqueta de estado (<code>printedStatus: "pending" | "printed"</code>) que se almacena junto a cada informe en el servidor de Eunoia.
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-slate-400">
                    <li><strong>Computadora Emisora (Terapeuta/Médico):</strong> Escribe la evolución desde su casa o consultorio. Por defecto, todo informe nuevo entra con la etiqueta <code>"pending"</code> (Pendiente).</li>
                    <li><strong>Computadora Receptora (Secretaría del Centro Eunoia):</strong> Tiene corriendo el agente en segundo plano (Python o PowerShell). Este agente consulta constantemente a nuestra plataforma si hay reportes con estado <code>"pending"</code>.</li>
                    <li><strong>Impresión Física Automática:</strong> Al detectar un informe pendiente, la receptora lo manda a imprimir físicamente de forma transparente. Inmediatamente después, le envía una confirmación al servidor de Eunoia modificando la etiqueta del reporte a <code>"printed"</code> (Impreso).</li>
                  </ul>
                  <p className="mt-2 text-3xs text-cyan-300 bg-cyan-950/30 p-2 rounded-lg border border-cyan-500/20">
                    Esto asegura que cada informe de evolución se imprima <strong>exactamente una sola vez</strong> de forma física en secretaría, evitando papeles duplicados u olvidos en el archivador analógico del residente.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
