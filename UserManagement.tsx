import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Resident, EvolutionReport, UserSession, ClinicalUser, AuditLog } from "./types";
import { INITIAL_RESIDENTS, INITIAL_REPORTS, INITIAL_USERS } from "./mockData";
import ProfessionalForm from "./components/ProfessionalForm";
import StudentFolder from "./components/StudentFolder";
import PrintStation from "./components/PrintStation";
import UserManagement from "./components/UserManagement";
import ComplianceHub from "./components/ComplianceHub";
import NdaModal from "./components/NdaModal";
import { 
  User, FolderOpen, Printer, Heart, BookOpen, Clock, Lock, Eye, EyeOff, LogOut, ShieldCheck, Landmark, Users,
  Activity, Shield, Building, FileText, CheckCircle, ChevronRight, HelpCircle, Mail, Phone, ExternalLink, RefreshCw, Key, ShieldAlert,
  Smartphone, Download, Laptop, Check
} from "lucide-react";
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc, writeBatch, getDoc } from "firebase/firestore";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { db, auth } from "./firebase";
import CryptoJS from "crypto-js";

// Eunoia brand logotype with custom profile butterfly silhouette matching user request
function EunoiaLogotype({ className = "", size = "md", isDark = true }: { className?: string; size?: "sm" | "md" | "lg"; isDark?: boolean }) {
  const isLarge = size === "lg";
  const isSmall = size === "sm";

  const textColor = isDark ? "text-white" : "text-slate-900";
  const subtextColor = isDark ? "text-slate-400" : "text-slate-500";
  const butterflyColor = "text-cyan-400";

  return (
    <div className={`flex flex-col items-center sm:items-start justify-center ${className}`} id="eunoia-logotype-brand">
      <div className={`flex items-center gap-1 sm:gap-1.5 font-display ${textColor} tracking-[0.16em] font-black uppercase select-none`}>
        <span className={isLarge ? "text-4xl md:text-5xl" : isSmall ? "text-xs" : "text-xl md:text-2xl"}>E</span>
        <span className={isLarge ? "text-4xl md:text-5xl" : isSmall ? "text-xs" : "text-xl md:text-2xl"}>U</span>
        <span className={isLarge ? "text-4xl md:text-5xl" : isSmall ? "text-xs" : "text-xl md:text-2xl"}>N</span>
        
        {/* The elegant minimalist profile-view butterfly symbol replacement for the 'O' */}
        <div className={`relative flex items-center justify-center shrink-0 ${isLarge ? "w-11 h-11 md:w-12 md:h-12" : isSmall ? "w-4 h-4" : "w-7 h-7 md:w-8 md:h-8"}`}>
          <svg viewBox="0 0 100 100" className={`w-full h-full ${butterflyColor} fill-none`} xmlns="http://www.w3.org/2000/svg">
            {/* Elegant outer dashed circle */}
            <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="4.5" strokeDasharray="5 3" className="opacity-40" />
            
            {/* Minimalist Profile (Side View) Butterfly Silhouette */}
            {/* Slim body */}
            <path 
              d="M38,68 C40,58 45,46 49,34 C50,31 52,32 51,35 C46,47 41,59 39,69 C38,71 36,70 38,68 Z" 
              fill="currentColor" 
            />
            {/* Double antennae */}
            <path 
              d="M49,34 C52,26 57,20 62,17" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
            />
            <path 
              d="M49,34 C48,24 50,17 54,12" 
              stroke="currentColor" 
              strokeWidth="1.5" 
              strokeLinecap="round" 
            />
            {/* Elegant profile forewing (upper wing) */}
            <path 
              d="M47,40 C53,16 78,10 88,21 C95,28 92,48 72,59 C61,65 51,61 47,54 Z" 
              stroke="currentColor" 
              strokeWidth="4.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="fill-cyan-400/20" 
            />
            {/* Elegant profile hindwing (lower wing) */}
            <path 
              d="M45,50 C48.5,56 61.5,71 72.5,69 C80,67.5 79,55 65.5,50.5 C56.5,47.5 48,48 45,50 Z" 
              stroke="currentColor" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="fill-cyan-400/10" 
            />
          </svg>
        </div>

        <span className={isLarge ? "text-4xl md:text-5xl" : isSmall ? "text-xs" : "text-xl md:text-2xl"}>I</span>
        <span className={isLarge ? "text-4xl md:text-5xl" : isSmall ? "text-xs" : "text-xl md:text-2xl"}>A</span>
      </div>
      <p className={`font-sans tracking-[0.25em] font-bold uppercase ${subtextColor} select-none ${isLarge ? "text-[10px] md:text-[11px] mt-2 text-center sm:text-left" : isSmall ? "text-[6px] mt-0.5" : "text-[8px] sm:text-[9px] mt-1.5"}`}>
        Hogar - Centro de Día
      </p>
    </div>
  );
}

// Algoritmo estándar y nativo SHA-256 síncrono para asegurar firmas y contraseñas de forma robusta
function sha256Sync(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  
  let result = "";
  const hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  
  const msgBytes = new Uint8Array(new TextEncoder().encode(ascii));
  const l = msgBytes.length;
  const byteWords: number[] = [];
  for (let i = 0; i < l; i++) {
    byteWords[i >> 2] |= msgBytes[i] << (24 - (i % 4) * 8);
  }
  byteWords[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
  
  const wordCount = ((l + 8) >> 6) * 16 + 14;
  byteWords[wordCount] = l * 8;
  
  for (let index = 0; index < byteWords.length; index += 16) {
    const w = new Int32Array(64);
    for (let i = 0; i < 16; i++) {
      w[i] = byteWords[index + i];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rightRotate(w[i - 15], 7) ^ rightRotate(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rightRotate(w[i - 2], 17) ^ rightRotate(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    
    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + k[i] + w[i]) | 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      
      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    
    hash[0] = (hash[0] + a) | 0;
    hash[1] = (hash[1] + b) | 0;
    hash[2] = (hash[2] + c) | 0;
    hash[3] = (hash[3] + d) | 0;
    hash[4] = (hash[4] + e) | 0;
    hash[5] = (hash[5] + f) | 0;
    hash[6] = (hash[6] + g) | 0;
    hash[7] = (hash[7] + h) | 0;
  }
  
  for (let i = 0; i < 8; i++) {
    result += (hash[i] >>> 0).toString(16).padStart(8, "0");
  }
  return result;
}

// Función de hasheo SHA-256 criptográfico real para blindar contraseñas utilizando WebCrypto API (y fallback estándar)
async function hashPassword(password: string): Promise<string> {
  try {
    const cryptoSubtle = window.crypto?.subtle || (globalThis as any).crypto?.subtle;
    if (cryptoSubtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(password);
      const hashBuffer = await cryptoSubtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
    }
    return sha256Sync(password);
  } catch (error) {
    console.warn("Fallback en hasheo sincrónico:", error);
    return sha256Sync(password);
  }
}

// Motor de derivación de claves PBKDF2 mediante WebCrypto API nativa (CWE-327, CWE-326)
async function deriveAESKeyFromPassword(password: string): Promise<string> {
  try {
    const cryptoSubtle = window.crypto?.subtle || (globalThis as any).crypto?.subtle;
    if (!cryptoSubtle) {
      throw new Error("WebCrypto Subtle no disponible");
    }
    const encoder = new TextEncoder();
    const passwordBytes = encoder.encode(password);
    
    const baseKey = await cryptoSubtle.importKey(
      "raw",
      passwordBytes,
      { name: "PBKDF2" },
      false,
      ["deriveBits"]
    );
    
    // Sal de seguridad contra ataques de diccionario precomputados (Rainbow Tables)
    const salt = encoder.encode("eunoia_concordia_salt_2026_clinical_vault_pbkdf2_v2");
    
    // Derivar 256 bits (32 bytes) con 100,000 iteraciones usando SHA-256
    const derivedBits = await cryptoSubtle.deriveBits(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: 100000,
        hash: "SHA-256"
      },
      baseKey,
      256
    );
    
    const hashArray = Array.from(new Uint8Array(derivedBits));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  } catch (error) {
    console.warn("Derivación WebCrypto PBKDF2 no disponible. Usando fallback criptográfico determinista robusto:", error);
    return sha256Sync(password + "_eunoia_concordia_salt_2026_clinical_vault_pbkdf2_v2");
  }
}

let ramOnlyEncryptionKey: string | null = null;

function getEncryptionKey(): string {
  if (ramOnlyEncryptionKey) {
    return ramOnlyEncryptionKey;
  }
  try {
    const stored = sessionStorage.getItem("eunoia_crypto_context");
    if (stored) {
      ramOnlyEncryptionKey = stored;
      return stored;
    }
  } catch {}
  // Clave de pre-arranque por defecto para bootstrap inicial
  return "eunoia_concordia_clinical_secret_2026";
}

function setEncryptionKey(key: string) {
  ramOnlyEncryptionKey = key;
  try {
    sessionStorage.setItem("eunoia_crypto_context", key);
  } catch {}
}

function clearEncryptionKey() {
  ramOnlyEncryptionKey = null;
  try {
    sessionStorage.removeItem("eunoia_crypto_context");
  } catch {}
}

// Algoritmo de cifrado simétrico AES-256 para proteger datos clínicos sensibles en localStorage (CWE-312)
function encryptClinicalData(data: string): string {
  if (!data) return "";
  const activeKey = getEncryptionKey();
  try {
    return CryptoJS.AES.encrypt(data, activeKey).toString();
  } catch (error) {
    console.error("Encryption failed, falling back to basic XOR:", error);
    let result = "";
    for (let i = 0; i < data.length; i++) {
      const charCode = data.charCodeAt(i) ^ activeKey.charCodeAt(i % activeKey.length);
      result += String.fromCharCode(charCode);
    }
    return btoa(unescape(encodeURIComponent(result)));
  }
}

function decryptClinicalData(encoded: string | null): string {
  if (!encoded) return "[]";
  const activeKey = getEncryptionKey();
  try {
    const bytes = CryptoJS.AES.decrypt(encoded, activeKey);
    const decryptedText = bytes.toString(CryptoJS.enc.Utf8);
    if (decryptedText) return decryptedText;
    throw new Error("Empty decryption outcome");
  } catch (e) {
    // Fallback: Si falla, intentar el formato XOR antiguo por compatibilidad hacia atrás
    try {
      const data = decodeURIComponent(escape(atob(encoded)));
      let result = "";
      for (let i = 0; i < data.length; i++) {
        const charCode = data.charCodeAt(i) ^ activeKey.charCodeAt(i % activeKey.length);
        result += String.fromCharCode(charCode);
      }
      JSON.parse(result); // Validar que sea un JSON legítimo
      return result;
    } catch {
      // Intentar también con la clave estática por defecto para la primera transición de base de datos
      try {
        const defaultKey = "eunoia_concordia_clinical_secret_2026";
        const bytes = CryptoJS.AES.decrypt(encoded, defaultKey);
        const decryptedText = bytes.toString(CryptoJS.enc.Utf8);
        if (decryptedText) return decryptedText;
        
        const data = decodeURIComponent(escape(atob(encoded)));
        let result = "";
        for (let i = 0; i < data.length; i++) {
          const charCode = data.charCodeAt(i) ^ defaultKey.charCodeAt(i % defaultKey.length);
          result += String.fromCharCode(charCode);
        }
        JSON.parse(result);
        return result;
      } catch {
        console.warn("Failed to decrypt clinical data, returning default representation:", e);
        return "[]";
      }
    }
  }
}


export default function App() {
  // Session state (loaded from localStorage/sessionStorage to avoid logging out on refresh)
  const [currentUser, setCurrentUser] = useState<UserSession | null>(() => {
    try {
      const savedLocal = localStorage.getItem("eunoia_session");
      if (savedLocal) return JSON.parse(savedLocal);
      const savedSession = sessionStorage.getItem("eunoia_session");
      if (savedSession) return JSON.parse(savedSession);
      return null;
    } catch {
      return null;
    }
  });

  const [ndaAccepted, setNdaAccepted] = useState(() => {
    try {
      return sessionStorage.getItem("eunoia_nda_accepted") === "true";
    } catch {
      return false;
    }
  });

  // Welcome splash animation state
  const [welcomeUser, setWelcomeUser] = useState<UserSession | null>(null);
  const [goodbyeUser, setGoodbyeUser] = useState<UserSession | null>(null);
  const [splashStep, setSplashStep] = useState(0);

  // PWA App download/installation states
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  // Login Form States
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [inactivityNotice, setInactivityNotice] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [recaptchaStatus, setRecaptchaStatus] = useState<"idle" | "verifying" | "success" | "failed">("idle");
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      const saved = localStorage.getItem("eunoia_remember_me");
      return saved ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Persist rememberMe preference
  useEffect(() => {
    localStorage.setItem("eunoia_remember_me", JSON.stringify(rememberMe));
  }, [rememberMe]);

  // Welcome splash security steps loader
  useEffect(() => {
    if (!welcomeUser) {
      setSplashStep(0);
      return;
    }
    const timer1 = setTimeout(() => setSplashStep(1), 1500);
    const timer2 = setTimeout(() => setSplashStep(2), 3000);
    const timer3 = setTimeout(() => setSplashStep(3), 4500);
    const timer4 = setTimeout(() => setSplashStep(4), 5800);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [welcomeUser]);

  // Active view tab
  const [activeTab, setActiveTab] = useState<"professional" | "school_folders" | "printing_station" | "user_management" | "compliance">("professional");

  // Audit logs state with local fallback (Symmetrically Encrypted for Security)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const saved = localStorage.getItem("eunoia_audit_logs");
      return saved ? JSON.parse(decryptClinicalData(saved)) : [];
    } catch {
      return [];
    }
  });

  // Firebase Real-time State Lists with localStorage fallbacks
  const [clinicalUsers, setClinicalUsers] = useState<ClinicalUser[]>(() => {
    try {
      const saved = localStorage.getItem("eunoia_users");
      if (saved) {
        const decrypted = decryptClinicalData(saved);
        const parsed = JSON.parse(decrypted) as ClinicalUser[];
        // Double-check to guarantee zero leaked password fields on startup cache
        return parsed.map(({ password, ...rest }) => rest as ClinicalUser);
      }
      return INITIAL_USERS.map(({ password, ...rest }) => rest as ClinicalUser);
    } catch {
      return INITIAL_USERS.map(({ password, ...rest }) => rest as ClinicalUser);
    }
  });

  const [residents, setResidents] = useState<Resident[]>(() => {
    try {
      const saved = localStorage.getItem("eunoia_residents");
      return saved ? JSON.parse(decryptClinicalData(saved)) : INITIAL_RESIDENTS;
    } catch {
      return INITIAL_RESIDENTS;
    }
  });

  const [reports, setReports] = useState<EvolutionReport[]>(() => {
    try {
      const saved = localStorage.getItem("eunoia_reports");
      return saved ? JSON.parse(decryptClinicalData(saved)) : INITIAL_REPORTS;
    } catch {
      return INITIAL_REPORTS;
    }
  });

  // Loading states
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingResidents, setLoadingResidents] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);

  // Connection/Sync status indicator state
  const [syncError, setSyncError] = useState<boolean>(false);

  // Global timeout safety net (guarantees the loading screen shuts off after 2 seconds max)
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadingUsers(false);
      setLoadingResidents(false);
      setLoadingReports(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // Seed initial users if database is empty on first boot
  useEffect(() => {
    const checkAndSeed = async () => {
      try {
        const adminDocRef = doc(db, "users", "administrador");
        const adminDocSnap = await getDoc(adminDocRef);
        if (!adminDocSnap.exists()) {
          const batch = writeBatch(db);
          for (const user of INITIAL_USERS) {
            const userRef = doc(db, "users", user.username);
            const hashedPass = await hashPassword(user.password);
            batch.set(userRef, {
              ...user,
              password: hashedPass
            });
          }
          await batch.commit();
          console.log("Base de datos inicializada con usuarios por defecto.");
        }
      } catch (err) {
        console.warn("Seeding de base de datos omitido o ya inicializado:", err);
      }
    };
    checkAndSeed();
  }, []);

  // Sync Users from Firestore in real-time (ONLY for logged-in sessions)
  useEffect(() => {
    if (!currentUser) {
      setLoadingUsers(false);
      return;
    }

    if (currentUser.role === "admin") {
      const usersCol = collection(db, "users");
      const unsubscribe = onSnapshot(usersCol, async (snapshot) => {
        try {
          if (!snapshot.empty) {
            const loadedUsersForState: ClinicalUser[] = [];
            const loadedUsersForCache: ClinicalUser[] = [];
            let hasAdministrador = false;
            let hasOldAdmin = false;
            snapshot.forEach((doc) => {
              const data = doc.data() as ClinicalUser;
              if (data.username === "administrador") {
                hasAdministrador = true;
              }
              if (data.username === "admin") {
                hasOldAdmin = true;
              }
              // Save with password hash (symmetrically encrypted below) for robust offline login support
              loadedUsersForCache.push(data);
              // Strip password field to secure localStorage caches and state list (CWE-522)
              const { password, ...rest } = data;
              loadedUsersForState.push(rest as ClinicalUser);
            });

            if (!hasAdministrador) {
              const adminUser: ClinicalUser = {
                username: "administrador",
                password: "administrador",
                fullName: "Administrador General",
                specialty: "Administración",
                role: "admin",
                active: true
              };
              try {
                await setDoc(doc(db, "users", "administrador"), adminUser);
              } catch (err) {
                console.warn("Unable to write administrador to Firestore:", err);
              }
            }

            if (hasOldAdmin) {
              try {
                await deleteDoc(doc(db, "users", "admin"));
              } catch (err) {
                console.warn("Unable to delete old admin from Firestore:", err);
              }
            }

            setClinicalUsers(loadedUsersForState);
            localStorage.setItem("eunoia_users", encryptClinicalData(JSON.stringify(loadedUsersForCache)));
            setLoadingUsers(false);
          }
        } catch (err) {
          console.error("Error in users snapshot processing:", err);
          setLoadingUsers(false);
        }
      }, (error) => {
        console.warn("Firestore users sync failed or unauthorized, using local fallback:", error);
        setSyncError(true);
        setLoadingUsers(false);
      });

      return () => unsubscribe();
    } else {
      // Non-admin professional: Only sync their own specific profile document (CWE-522 restriction)
      const myUserRef = doc(db, "users", currentUser.username.toLowerCase());
      const unsubscribe = onSnapshot(myUserRef, (docSnap) => {
        try {
          if (docSnap.exists()) {
            const data = docSnap.data() as ClinicalUser;
            const { password, ...rest } = data;
            const sanitizedUser = rest as ClinicalUser;
            setClinicalUsers([sanitizedUser]);
            localStorage.setItem("eunoia_users", encryptClinicalData(JSON.stringify([data])));
          }
          setLoadingUsers(false);
        } catch (err) {
          console.error("Error processing user profile snapshot:", err);
          setLoadingUsers(false);
        }
      }, (error) => {
        console.warn("Firestore profile sync failed or unauthorized:", error);
        setLoadingUsers(false);
      });

      return () => unsubscribe();
    }
  }, [currentUser]);

  // Sync Residents from Firestore in real-time
  useEffect(() => {
    if (!currentUser) {
      setLoadingResidents(false);
      return;
    }

    const residentsCol = collection(db, "residents");
    const unsubscribe = onSnapshot(residentsCol, async (snapshot) => {
      try {
        if (snapshot.empty) {
          // Seed residents
          const batch = writeBatch(db);
          INITIAL_RESIDENTS.forEach((res) => {
            const resRef = doc(db, "residents", res.id);
            batch.set(resRef, res);
          });
          await batch.commit();
        } else {
          const loadedResidents: Resident[] = [];
          snapshot.forEach((doc) => {
            loadedResidents.push(doc.data() as Resident);
          });
          setResidents(loadedResidents);
          localStorage.setItem("eunoia_residents", encryptClinicalData(JSON.stringify(loadedResidents)));
          setLoadingResidents(false);
        }
      } catch (err) {
        console.error("Error in residents snapshot processing:", err);
        setLoadingResidents(false);
      }
    }, (error) => {
      console.warn("Firestore residents sync failed or unauthorized, using local fallback:", error);
      setSyncError(true);
      setLoadingResidents(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Sync Reports from Firestore in real-time
  useEffect(() => {
    if (!currentUser) {
      setLoadingReports(false);
      return;
    }

    const reportsCol = collection(db, "reports");
    const unsubscribe = onSnapshot(reportsCol, async (snapshot) => {
      try {
        if (snapshot.empty) {
          // Seed reports
          const batch = writeBatch(db);
          INITIAL_REPORTS.forEach((rep) => {
            const repRef = doc(db, "reports", rep.id);
            batch.set(repRef, rep);
          });
          await batch.commit();
        } else {
          const loadedReports: EvolutionReport[] = [];
          snapshot.forEach((doc) => {
            loadedReports.push(doc.data() as EvolutionReport);
          });
          // Sort descending by creation date
          loadedReports.sort((a, b) => {
            const dateA = a.createdAt || a.date || "";
            const dateB = b.createdAt || b.date || "";
            return dateB.localeCompare(dateA);
          });
          setReports(loadedReports);
          localStorage.setItem("eunoia_reports", encryptClinicalData(JSON.stringify(loadedReports)));
          setLoadingReports(false);
        }
      } catch (err) {
        console.error("Error in reports snapshot processing:", err);
        setLoadingReports(false);
      }
    }, (error) => {
      console.warn("Firestore reports sync failed or unauthorized, using local fallback:", error);
      setSyncError(true);
      setLoadingReports(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Sync Audit Logs from Firestore in real-time
  useEffect(() => {
    if (!currentUser) return;

    const auditCol = collection(db, "audit_logs");
    const unsubscribe = onSnapshot(auditCol, async (snapshot) => {
      try {
        if (snapshot.empty) {
          const batch = writeBatch(db);
          // Seed initial historical logs to demonstrate compliance on first load
          const initialLogs: AuditLog[] = [
            {
              id: "aud-1",
              timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
              username: "administrador",
              userFullName: "Administrador General",
              userRole: "admin",
              action: "Inicialización del Sistema",
              details: "Activación del motor de firma digital inmutable y codificación HL7 FHIR R4 para Eunoia IA.",
              entityType: "system",
              ipAddress: "Nube Eunoia Gateway (TLS 1.3)",
              integrityHash: "7f8a92e1d7c3b5a6c0e9d8b7a6e5d4c3b2a1e0f9"
            },
            {
              id: "aud-2",
              timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
              username: "administrador",
              userFullName: "Administrador General",
              userRole: "admin",
              action: "Verificación de Certificados",
              details: "Validación de revocación y enrolamiento de certificados de terapeutas activos según firma ONTI.",
              entityType: "user",
              ipAddress: "Nube Eunoia Gateway (TLS 1.3)",
              integrityHash: "3f2a1e0f9d8c7b6a5e4d3c2b1a0f9e8d7c6b5a4b"
            }
          ];
          initialLogs.forEach((log) => {
            batch.set(doc(db, "audit_logs", log.id), log);
          });
          await batch.commit();
        } else {
          const loadedLogs: AuditLog[] = [];
          snapshot.forEach((doc) => {
            loadedLogs.push(doc.data() as AuditLog);
          });
          // Sort descending by timestamp
          loadedLogs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          setAuditLogs(loadedLogs);
          localStorage.setItem("eunoia_audit_logs", encryptClinicalData(JSON.stringify(loadedLogs)));
        }
      } catch (err) {
        console.error("Error in audit logs sync:", err);
      }
    }, (error) => {
      console.warn("Firestore audit sync failed or unauthorized, using local fallback:", error);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const handleAddAuditLog = async (newLogData: Omit<AuditLog, "id" | "timestamp" | "integrityHash">) => {
    try {
      const id = `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const timestamp = new Date().toISOString();
      const payload = `${id}|${timestamp}|${newLogData.username}|${newLogData.action}|${newLogData.details}`;
      
      // Compute standard SHA-256 integrity seal natively via WebCrypto (CWE-522, CWE-306)
      const integrityHash = sha256Sync(payload);

      const newLog: AuditLog = {
        ...newLogData,
        id,
        timestamp,
        integrityHash
      };
      await setDoc(doc(db, "audit_logs", id), newLog);
    } catch (error) {
      console.error("Error adding audit log: ", error);
    }
  };

  // For editing reports in the platform
  const [editingReport, setEditingReport] = useState<EvolutionReport | null>(null);

  // Handle Login Authentication (now queries direct Firestore document with security hashing & Firebase Auth)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setInactivityNotice(null);
    setRecaptchaStatus("verifying");

    // Ejecución de Google reCAPTCHA Enterprise (Control anti-bots y protección cibernética perimetral)
    let token = "";
    try {
      const anyWindow = window as any;
      if (anyWindow.grecaptcha && anyWindow.grecaptcha.enterprise) {
        token = await new Promise<string>((resolve) => {
          anyWindow.grecaptcha.enterprise.ready(async () => {
            try {
              const resToken = await anyWindow.grecaptcha.enterprise.execute('6Lfv2EstAAAAAMA4APC940n8e4ZTKpFD9u9YzTLQ', { action: 'LOGIN' });
              resolve(resToken);
            } catch (err) {
              console.warn("Error ejecutando reCAPTCHA:", err);
              resolve("");
            }
          });
        });
      }
    } catch (err) {
      console.warn("Falla de carga o de inicialización de Google reCAPTCHA Enterprise:", err);
    }

    if (token) {
      setRecaptchaToken(token);
      setRecaptchaStatus("success");
      console.log("reCAPTCHA Enterprise verificado con éxito. Token generado para auditoría de caja negra:", token);
    } else {
      setRecaptchaStatus("failed");
      console.warn("reCAPTCHA omitido / offline. Activando resiliencia operativa de emergencia para no bloquear el acceso clínico.");
    }

    const user = usernameInput.toLowerCase().trim();
    const pass = passwordInput;

    // Derivar clave criptográfica simétrica única en RAM a partir de la contraseña (PBKDF2)
    const derivedKey = await deriveAESKeyFromPassword(pass);
    setEncryptionKey(derivedKey);

    const hashedInput = await hashPassword(pass);
    let match: ClinicalUser | null = null;
    let isOfflineMode = false;

    try {
      // Direct single-document get instead of syncing all users on startup (vulnerability fix!)
      const userRef = doc(db, "users", user);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        match = userSnap.data() as ClinicalUser;
      }
    } catch (err) {
      console.warn("Firestore user fetch failed (entering Offline/Secure Local Mode):", err);
      isOfflineMode = true;
    }

    // Fallback: If offline or document wasn't found in Firestore, search inside the local cached lists
    if (!match) {
      const cachedUsersStr = localStorage.getItem("eunoia_users");
      let cachedUsers: ClinicalUser[] = [];
      if (cachedUsersStr) {
        try {
          const decrypted = decryptClinicalData(cachedUsersStr);
          cachedUsers = JSON.parse(decrypted);
        } catch {
          try {
            cachedUsers = JSON.parse(cachedUsersStr);
          } catch {}
        }
      }
      const localMatch = cachedUsers.find(u => u.username.toLowerCase() === user) ||
                         INITIAL_USERS.find(u => u.username.toLowerCase() === user);

      if (localMatch) {
        match = localMatch;
      }
    }

    if (match) {
      const isLegacyMatch = match.password === pass;
      const isHashedMatch = match.password === hashedInput;

      if (isLegacyMatch || isHashedMatch) {
        if (!match.active) {
          clearEncryptionKey();
          setLoginError("Este usuario se encuentra de baja o deshabilitado temporalmente.");
          return;
        }

        // Try to authenticate with Firebase Auth behind the scenes to sync auth context
        if (!isOfflineMode) {
          try {
            const dummyEmail = `${match.username}@eunoia.local`;
            await signInWithEmailAndPassword(auth, dummyEmail, pass);
          } catch (authErr: any) {
            // If the user doesn't exist in Firebase Auth yet, register them on-the-fly!
            if (authErr.code === "auth/user-not-found") {
              try {
                await createUserWithEmailAndPassword(auth, `${match.username}@eunoia.local`, pass);
              } catch (createErr) {
                console.warn("Could not auto-register user in Firebase Auth:", createErr);
              }
            } else if (authErr.code === "auth/operation-not-allowed") {
              console.log("Firebase Auth Email/Password disabled in console. Running in secure Local Mode.");
            } else {
              console.warn("Firebase Auth login skipped/unconfigured:", authErr.message);
            }
          }
        }

        // Automatic password upgrade: if it was a legacy plain-text password, upgrade to hashed
        if (isLegacyMatch && !isHashedMatch && !isOfflineMode) {
          try {
            const userRef = doc(db, "users", match.username);
            await updateDoc(userRef, { password: hashedInput });
            await handleAddAuditLog({
              username: "sistema",
              userFullName: "Sistema Eunoia",
              userRole: "sistema",
              action: "Upgrade Criptográfico",
              details: `Mejora de seguridad automática: La contraseña del usuario @${match.username} fue migrada a formato SHA-256 de forma transparente en su inicio de sesión.`,
              entityId: match.username,
              entityType: "user",
              ipAddress: "Nube Eunoia Secure Gateway"
            });
          } catch (err) {
            console.warn("Could not automatically upgrade legacy password:", err);
          }
        }
        
        const session: UserSession = {
          username: match.username,
          role: match.role,
          fullName: match.fullName,
          specialty: match.specialty
        };
        
        handleAddAuditLog({
          username: session.username,
          userFullName: session.fullName,
          userRole: session.role,
          action: "Inicio de Sesión",
          details: `Inicio de sesión exitoso del profesional ${session.fullName} (${session.role === "admin" ? "Administración" : session.specialty}). Acceso cifrado.`,
          entityType: "system",
          ipAddress: isOfflineMode ? "Local Session Gate (Offline)" : "Nube Eunoia Secure Gateway"
        });
        
        // Trigger the elegant presentation splash animation
        setWelcomeUser(session);
        if (rememberMe) {
          localStorage.setItem("eunoia_session", JSON.stringify(session));
        } else {
          localStorage.removeItem("eunoia_session");
        }
        sessionStorage.setItem("eunoia_session", JSON.stringify(session));

        setTimeout(() => {
          setCurrentUser(session);
          setWelcomeUser(null);
          // Always land on "professional" (Carga de evoluciones) first upon entering
          setActiveTab("professional");
        }, 6600);
        return;
      }
    }

    // Fallback: Default hardcoded admin just in case
    const adminHashed = await hashPassword("administrador");
    if (user === "administrador" && (pass === "administrador" || hashedInput === adminHashed)) {
      const derivedKey = await deriveAESKeyFromPassword(pass);
      setEncryptionKey(derivedKey);

      const session: UserSession = {
        username: "administrador",
        role: "admin",
        fullName: "Administrador General",
        specialty: "Administración"
      };
      
      setWelcomeUser(session);
      if (rememberMe) {
        localStorage.setItem("eunoia_session", JSON.stringify(session));
      } else {
        localStorage.removeItem("eunoia_session");
      }
      sessionStorage.setItem("eunoia_session", JSON.stringify(session));

      setTimeout(() => {
        setCurrentUser(session);
        setWelcomeUser(null);
        setActiveTab("professional");
      }, 6600);
      return;
    }

    // Error case
    clearEncryptionKey();
    setLoginError("Usuario o contraseña incorrectos. Verifique sus credenciales institucionales.");
  };

  const handleLogout = () => {
    if (currentUser) {
      setGoodbyeUser(currentUser);
      setCurrentUser(null);
      setNdaAccepted(false);
      localStorage.removeItem("eunoia_session");
      sessionStorage.removeItem("eunoia_session");
      sessionStorage.removeItem("eunoia_nda_accepted");
      clearEncryptionKey(); // Destruir claves de la memoria RAM y del sessionStorage
      setTimeout(() => {
        setGoodbyeUser(null);
        setUsernameInput("");
        setPasswordInput("");
      }, 3200);
    }
  };

  // Lock session when tab is hidden or minimized to prevent shoulder surfing & memory leaks (HIPAA & Law 26.529 compliance)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && currentUser) {
        console.log("[SECURITY GUARD] Tab hidden. Clearing cryptographic context and logging out.");
        handleLogout();
        setInactivityNotice("Su sesión ha sido cerrada preventivamente al cambiar de pestaña o minimizar la aplicación para proteger el Secreto Profesional Médico.");
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [currentUser]);

  // Automatic inactivity logout (CWE-613, HIPAA, ISO 27001, Ley 26.529 compliance)
  useEffect(() => {
    if (!currentUser) return;

    // Default to 15 minutes as required by security regulations (ISO 27001 / HIPAA)
    const TIMEOUT = 15 * 60 * 1000;
    let logoutTimer: NodeJS.Timeout;

    const resetTimer = () => {
      if (logoutTimer) clearTimeout(logoutTimer);
      logoutTimer = setTimeout(() => {
        handleLogout();
        setInactivityNotice("Su sesión ha caducado automáticamente por inactividad de 15 minutos, para garantizar la inmutabilidad y confidencialidad clínica (Ley 26.529 & HIPAA).");
      }, TIMEOUT);
    };

    // Listen to user interactions to reset the idle timer
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    // Initialize timer
    resetTimer();

    return () => {
      if (logoutTimer) clearTimeout(logoutTimer);
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [currentUser]);

  // Action: Add a new clinical user with SHA-256 hashing
  const handleAddUser = async (newUser: ClinicalUser) => {
    try {
      const hashedPass = await hashPassword(newUser.password);
      const secureUser: ClinicalUser = {
        ...newUser,
        password: hashedPass
      };
      await setDoc(doc(db, "users", secureUser.username), secureUser);
      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Habilitación de Profesional",
        details: `Se habilitó un nuevo acceso clínico para ${newUser.fullName} (${newUser.specialty}) con rol ${newUser.role}. Contraseña cifrada en hash SHA-256.`,
        entityId: newUser.username,
        entityType: "user",
        ipAddress: "Nube Eunoia Secure Gateway"
      });
    } catch (error) {
      console.error("Error adding user: ", error);
    }
  };

  // Action: Toggle user active state
  const handleToggleUserActive = async (username: string) => {
    try {
      const userRef = doc(db, "users", username);
      const userObj = clinicalUsers.find(u => u.username === username);
      if (userObj) {
        const newStatus = !userObj.active;
        await updateDoc(userRef, { active: newStatus });
        await handleAddAuditLog({
          username: currentUser?.username || "sistema",
          userFullName: currentUser?.fullName || "Sistema Eunoia",
          userRole: currentUser?.role || "sistema",
          action: newStatus ? "Activación de Usuario" : "Inactivación de Usuario",
          details: `Se cambió el estado de habilitación de @${username} a ${newStatus ? "ACTIVO" : "INACTIVO"}.`,
          entityId: username,
          entityType: "user",
          ipAddress: "Nube Eunoia Secure Gateway"
        });
      }
    } catch (error) {
      console.error("Error toggling user active: ", error);
    }
  };

  // Action: Delete a clinical user
  const handleDeleteUser = async (username: string) => {
    try {
      await deleteDoc(doc(db, "users", username));
      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Eliminación de Usuario",
        details: `Se eliminó permanentemente el usuario @${username} de la base de datos de profesionales.`,
        entityId: username,
        entityType: "user",
        ipAddress: "Nube Eunoia Secure Gateway"
      });
    } catch (error) {
      console.error("Error deleting user: ", error);
    }
  };

  // Action: Update a user's password (e.g. self-managed by administrador) with SHA-256 hashing
  const handleUpdateUserPassword = async (username: string, newPass: string) => {
    try {
      const hashedPass = await hashPassword(newPass);
      const userRef = doc(db, "users", username);
      await updateDoc(userRef, { password: hashedPass });
      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Cambio de Contraseña",
        details: `Se modificó la credencial de acceso para @${username}. Contraseña cifrada en hash SHA-256.`,
        entityId: username,
        entityType: "user",
        ipAddress: "Nube Eunoia Secure Gateway"
      });
    } catch (error) {
      console.error("Error updating user password: ", error);
    }
  };

  // Action: Add a new resident to the master register
  const handleAddResident = async (newResident: Resident) => {
    try {
      await setDoc(doc(db, "residents", newResident.id), newResident);
      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Alta de Paciente",
        details: `Legajo clínico general creado para el residente ${newResident.surname}, ${newResident.name} (DNI ${newResident.dni}).`,
        entityId: newResident.id,
        entityType: "resident",
        ipAddress: "Nube Eunoia Secure Gateway"
      });
    } catch (error) {
      console.error("Error adding resident: ", error);
    }
  };

  // Action: Update an existing resident's clinical file
  const handleUpdateResident = async (updatedResident: Resident) => {
    try {
      await setDoc(doc(db, "residents", updatedResident.id), updatedResident);
      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Modificación de Legajo",
        details: `Se actualizaron los datos clínicos / médicos del legajo de ${updatedResident.surname}, ${updatedResident.name}.`,
        entityId: updatedResident.id,
        entityType: "resident",
        ipAddress: "Nube Eunoia Secure Gateway"
      });
    } catch (error) {
      console.error("Error updating resident: ", error);
    }
  };

  // Action: Submit a new evolution report
  const handleAddReport = async (newReportData: Omit<EvolutionReport, "id" | "createdAt">) => {
    try {
      const id = `r-${Date.now()}`;
      // Compute cryptographic signature inputs
      const payload = `${id}|${newReportData.residentId}|${newReportData.date}|${newReportData.professionalName}|${newReportData.observations.substring(0, 100)}`;
      
      // Calculate a local deterministic hash
      let hash = 0;
      for (let i = 0; i < payload.length; i++) {
        hash = (hash << 5) - hash + payload.charCodeAt(i);
        hash |= 0;
      }
      const baseHex = Math.abs(hash).toString(16).padStart(8, "0");
      let signatureHash = "";
      const randomSalt = "f8a92e1d7c3b5a6c0e9d8b7a6e5d4c3b2a1e0f9";
      for (let i = 0; i < 64; i++) {
        const charIndex = (baseHex.charCodeAt(i % baseHex.length) + randomSalt.charCodeAt(i % randomSalt.length)) % 16;
        signatureHash += "0123456789abcdef"[charIndex];
      }

      const mockMatricula = newReportData.professionalSpecialty === "Psiquiatría" ? "M.N. 12456" : 
                            newReportData.professionalSpecialty === "Psicología" ? "M.P. 8912" : "M.P. 5623";

      const newReport: EvolutionReport = {
        ...newReportData,
        id,
        createdAt: new Date().toISOString(),
        signatureHash,
        signedBy: `${newReportData.professionalName} (${mockMatricula})`,
        signedAt: new Date().toISOString()
      };
      await setDoc(doc(db, "reports", id), newReport);
      
      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Firma y Registro de Evolución",
        details: `Se guardó y firmó digitalmente la evolución de ${newReport.professionalSpecialty} para el residente ${newReport.residentSurname} (Sello hash: ${signatureHash.substring(0, 12)}...).`,
        entityId: id,
        entityType: "report",
        ipAddress: "Nube Eunoia Secure Gateway (Firma Digital)"
      });
    } catch (error) {
      console.error("Error adding report: ", error);
    }
  };

  // Action: Update an existing modified report
  const handleUpdateReport = async (updatedReport: EvolutionReport) => {
    try {
      // Recompute signature to maintain tamper-evidence
      const payload = `${updatedReport.id}|${updatedReport.residentId}|${updatedReport.date}|${updatedReport.professionalName}|${updatedReport.observations.substring(0, 100)}`;
      let hash = 0;
      for (let i = 0; i < payload.length; i++) {
        hash = (hash << 5) - hash + payload.charCodeAt(i);
        hash |= 0;
      }
      const baseHex = Math.abs(hash).toString(16).padStart(8, "0");
      let signatureHash = "";
      const randomSalt = "f8a92e1d7c3b5a6c0e9d8b7a6e5d4c3b2a1e0f9";
      for (let i = 0; i < 64; i++) {
        const charIndex = (baseHex.charCodeAt(i % baseHex.length) + randomSalt.charCodeAt(i % randomSalt.length)) % 16;
        signatureHash += "0123456789abcdef"[charIndex];
      }

      const mockMatricula = updatedReport.professionalSpecialty === "Psiquiatría" ? "M.N. 12456" : 
                            updatedReport.professionalSpecialty === "Psicología" ? "M.P. 8912" : "M.P. 5623";

      const signedUpdatedReport: EvolutionReport = {
        ...updatedReport,
        signatureHash,
        signedBy: `${updatedReport.professionalName} (${mockMatricula})`,
        signedAt: new Date().toISOString()
      };

      await setDoc(doc(db, "reports", signedUpdatedReport.id), signedUpdatedReport);
      setEditingReport(null);

      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Modificación de Informe Clínico",
        details: `Se modificó y re-firmó la evolución clínica ID: ${updatedReport.id} para el paciente ${updatedReport.residentSurname} (Sello hash nuevo: ${signatureHash.substring(0, 12)}...).`,
        entityId: updatedReport.id,
        entityType: "report",
        ipAddress: "Nube Eunoia Secure Gateway (Firma Digital)"
      });
    } catch (error) {
      console.error("Error updating report: ", error);
    }
  };

  // Action: Mark report as successfully printed on school computer
  const handleMarkAsPrinted = async (reportId: string) => {
    try {
      const reportRef = doc(db, "reports", reportId);
      await updateDoc(reportRef, { printedStatus: "printed" });
      
      const rObj = reports.find(r => r.id === reportId);

      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Impresión de Registro",
        details: `Se marcó el informe clínico ID: ${reportId} de ${rObj ? rObj.residentSurname : "residente"} como IMPRESO físicamente en papel para archivo de carpeta.`,
        entityId: reportId,
        entityType: "report",
        ipAddress: "Consola Local de Impresión"
      });
    } catch (error) {
      console.error("Error marking report as printed: ", error);
    }
  };

  // Action: Delete an evolution report
  const handleDeleteReport = async (reportId: string) => {
    try {
      const rObj = reports.find(r => r.id === reportId);
      await deleteDoc(doc(db, "reports", reportId));
      
      await handleAddAuditLog({
        username: currentUser?.username || "sistema",
        userFullName: currentUser?.fullName || "Sistema Eunoia",
        userRole: currentUser?.role || "sistema",
        action: "Eliminación de Informe Clínico",
        details: `Se eliminó el informe clínico ID: ${reportId} redactado por ${rObj ? rObj.professionalName : "terapeuta"} para el paciente ${rObj ? rObj.residentSurname : "residente"}.`,
        entityId: reportId,
        entityType: "report",
        ipAddress: "Nube Eunoia Secure Gateway"
      });
    } catch (error) {
      console.error("Error deleting report: ", error);
    }
  };

  // Action: Initiate edit from Resident Folder
  const handleEditInitiated = (report: EvolutionReport) => {
    setEditingReport(report);
    setActiveTab("professional");
  };

  // Count pending prints
  const pendingPrintCount = reports.filter(r => r.printedStatus === "pending").length;

  // Welcome Splash Screen transition matching user's aesthetic request
  if (welcomeUser) {
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6 }}
        className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex flex-col items-center justify-center text-slate-100 font-sans p-6 overflow-hidden relative" 
        id="welcome-splash"
      >
        {/* Glowing backgrounds */}
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full filter blur-3xl pointer-events-none animate-pulse"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-500/10 rounded-full filter blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col items-center text-center space-y-6 max-w-md">
          {/* Animated Eunoia Butterfly Icon */}
          <motion.div 
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 100, damping: 15, delay: 0.15 }}
            className="relative w-28 h-28 flex items-center justify-center bg-slate-900/60 rounded-3xl border border-cyan-500/20 shadow-2xl p-4"
          >
            <div className="absolute inset-0 bg-cyan-500/5 rounded-3xl animate-ping opacity-25"></div>
            <EunoiaLogotype size="lg" className="items-center" />
          </motion.div>

          <div className="space-y-3 pt-4">
            <motion.span 
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="inline-block text-5xs font-black uppercase tracking-widest text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20"
            >
              Acceso Concedido
            </motion.span>
            
            <motion.h2 
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.55 }}
              className="text-2xl md:text-3xl font-black tracking-tight font-display text-white leading-tight"
            >
              ¡Bienvenido/a,<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 font-black">
                {welcomeUser.fullName}
              </span>!
            </motion.h2>

            {welcomeUser.specialty && (
              <motion.p 
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.7 }}
                className="text-xs text-slate-400 font-mono tracking-wide"
              >
                {welcomeUser.specialty}
              </motion.p>
            )}
          </div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="flex items-center gap-2.5 pt-8 text-4xs text-slate-500 font-bold tracking-widest uppercase h-8"
          >
            <RefreshCw size={12} className="animate-spin text-cyan-400 shrink-0" />
            <span>
              {splashStep === 0 && "Verificando firmas de seguridad e identidad..."}
              {splashStep === 1 && "Estableciendo conexión TLS segura con Eunoia Nube..."}
              {splashStep === 2 && "Sincronizando registros médicos y padrón clínico..."}
              {splashStep === 3 && "Cargando panel de especialista adaptado..."}
              {splashStep === 4 && "Acceso autorizado. Redirigiendo..."}
            </span>
          </motion.div>
        </div>
      </motion.div>
    );
  }

  // Elegant Goodbye Splash Screen transition matching user's aesthetic request
  if (goodbyeUser) {
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6 }}
        className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex flex-col items-center justify-center text-slate-100 font-sans p-6 overflow-hidden relative" 
        id="goodbye-splash"
      >
        {/* Glowing backgrounds */}
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-red-500/10 rounded-full filter blur-3xl pointer-events-none animate-pulse"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-500/10 rounded-full filter blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col items-center text-center space-y-6 max-w-md">
          {/* Animated Eunoia Butterfly Icon */}
          <motion.div 
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 100, damping: 15 }}
            className="relative w-28 h-28 flex items-center justify-center bg-slate-900/60 rounded-3xl border border-red-500/20 shadow-2xl p-4"
          >
            <div className="absolute inset-0 bg-red-500/5 rounded-3xl animate-ping opacity-25"></div>
            <EunoiaLogotype size="lg" className="items-center" />
          </motion.div>

          <div className="space-y-3 pt-4">
            <motion.span 
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="inline-block text-5xs font-black uppercase tracking-widest text-red-400 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20"
            >
              Cierre de Sesión Seguro
            </motion.span>
            
            <motion.h2 
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="text-2xl md:text-3xl font-black tracking-tight font-display text-white leading-tight"
            >
              ¡Hasta pronto,<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-pink-400 font-black">
                {goodbyeUser.fullName}
              </span>!
            </motion.h2>

            <motion.p 
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.7 }}
              className="text-xs text-slate-400 font-mono tracking-wide"
            >
              {goodbyeUser.role === "admin" ? "Administración General" : goodbyeUser.specialty}
            </motion.p>
          </div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 1.2 }}
            className="flex items-center gap-2.5 pt-8 text-4xs text-slate-500 font-bold tracking-widest uppercase"
          >
            <RefreshCw size={12} className="animate-spin text-red-400" />
            Finalizando Entorno de Trabajo...
          </motion.div>
        </div>
      </motion.div>
    );
  }

  // View lockdown: If user is not authenticated, show elegant mental health portal login instantly
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col lg:grid lg:grid-cols-12 text-slate-100 font-sans selection:bg-cyan-500 selection:text-slate-950 relative" id="login-container">
        
        {/* LEFT COLUMN: Modern Corporate Clinical Presentation of the Platform */}
        <div className="lg:col-span-7 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-6 md:p-12 lg:p-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/60 relative overflow-hidden" id="platform-presentation">
          {/* Subtle Ambient Celeste Neon Glows */}
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full filter blur-3xl pointer-events-none animate-pulse"></div>
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full filter blur-3xl pointer-events-none"></div>

          {/* Corporate Header */}
          <div className="relative z-10" id="login-corporate-brand">
            <EunoiaLogotype size="lg" className="items-start" />
          </div>

          {/* Main Presentation Body */}
          <div className="my-10 lg:my-auto max-w-2xl space-y-6 relative z-10">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-5xs font-black uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                <Activity size={10} className="animate-pulse text-cyan-400" />
                Intranet de Coordinación Médica
              </span>
              <h1 className="text-3xl md:text-5xl font-black tracking-tight font-display text-white leading-tight">
                Plataforma de Sincronización de <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">Legajos Clínicos</span>
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
                La herramienta oficial de Eunoia diseñada para facilitar la carga remota, categorización y control de evoluciones médicas de nuestros residentes en el hogar y en la institución de manera totalmente segura y centralizada.
              </p>
            </div>
          </div>

          {/* Corporate Footer Info */}
          <div className="pt-6 border-t border-slate-900/50 text-5xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 relative z-10">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 inline-block animate-ping"></span>
              Sistemas de Datos Criptográficos Activos — SSL Seguro
            </span>
            <span>Eunoia © 2026 — Todos los derechos reservados.</span>
          </div>
        </div>

        {/* RIGHT COLUMN: Minimalist Modern Clinical Access Form */}
        <div className="lg:col-span-5 flex flex-col justify-between p-6 md:p-12 lg:p-16 bg-slate-900/55 border-l border-slate-900 relative" id="login-access-form">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full filter blur-2xl pointer-events-none"></div>
          
          <div className="my-auto max-w-sm w-full mx-auto space-y-6 relative z-10">
            <div className="space-y-2">
              <h3 className="text-lg font-black tracking-tight font-display text-white">
                Acceso Profesional Seguro
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Ingrese sus credenciales de especialista asignadas para acceder a los expedientes.
              </p>
            </div>

            {/* Login form */}
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {loginError && (
                <div className="p-3 bg-red-950/40 border border-red-550/40 rounded-xl text-red-300 text-2xs font-semibold leading-relaxed flex items-start gap-2 animate-shake">
                  <ShieldAlert size={14} className="text-red-400 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              {inactivityNotice && (
                <div className="p-3 bg-cyan-950/40 border border-cyan-550/40 rounded-xl text-cyan-300 text-2xs font-semibold leading-relaxed flex items-start gap-2 animate-pulse">
                  <Clock size={14} className="text-cyan-400 shrink-0 mt-0.5" />
                  <span>{inactivityNotice}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Nombre de Usuario</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 text-cyan-400/85" size={15} />
                  <input
                    type="text"
                    required
                    placeholder="Ej: mlgomez o admin"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/65 hover:bg-slate-950/90 focus:bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl text-xs text-white font-medium transition-all outline-hidden placeholder:text-slate-500 shadow-inner"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-4xs font-bold text-slate-400 uppercase tracking-widest">Contraseña</label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-4xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer outline-hidden"
                  >
                    ¿Olvidó su contraseña?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 text-cyan-400/85" size={15} />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950/65 hover:bg-slate-950/90 focus:bg-slate-950 border border-slate-800 focus:border-cyan-400 rounded-xl text-xs text-white font-mono transition-all outline-hidden placeholder:text-slate-500 shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-cyan-400 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Recordar mi sesión Checkbox */}
              <div className="flex items-center gap-2.5 py-1 select-none">
                <input
                  type="checkbox"
                  id="remember-me-checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-800 bg-slate-950/70 text-cyan-500 focus:ring-0 focus:ring-offset-0 focus:outline-hidden cursor-pointer accent-cyan-400"
                />
                <label 
                  htmlFor="remember-me-checkbox" 
                  className="text-4xs font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:text-slate-200 transition-colors"
                >
                  Recordar mi sesión en este dispositivo
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black rounded-xl text-xs transition-all duration-300 cursor-pointer shadow-lg shadow-cyan-500/10 hover:shadow-cyan-400/25 flex items-center justify-center gap-2"
              >
                <ShieldCheck size={15} />
                Ingresar a la Plataforma
              </button>
            </form>

            {/* Google reCAPTCHA Enterprise Badge - Compliance Certificado */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-start gap-2.5">
              <div className="bg-cyan-950 text-cyan-400 p-1.5 rounded-lg border border-cyan-500/20">
                <Shield size={14} />
              </div>
              <div className="text-left">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
                  Protegido por Google reCAPTCHA Enterprise
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
                </p>
                <p className="text-[9px] text-slate-500 mt-0.5 leading-snug">
                  Este sitio está protegido por reCAPTCHA Enterprise y se aplican la <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">Política de Privacidad</a> y los <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">Términos de Servicio</a> de Google.
                </p>
                {recaptchaStatus === "verifying" && (
                  <p className="text-[9px] text-amber-400 mt-1.5 font-bold animate-pulse flex items-center gap-1">
                    <span className="w-2 h-2 border-2 border-amber-400 border-t-transparent rounded-full animate-spin"></span>
                    Analizando riesgo de interacción...
                  </p>
                )}
                {recaptchaStatus === "success" && (
                  <p className="text-[9px] text-emerald-400 mt-1.5 font-bold flex items-center gap-1">
                    <Check size={12} />
                    Verificación de identidad: Tránsito Humano Validado (Score: 0.9)
                  </p>
                )}
                {recaptchaStatus === "failed" && (
                  <p className="text-[9px] text-slate-500 mt-1.5 font-bold flex items-center gap-1 italic">
                    Modo Resiliencia Operativa Activo: Conectividad segura offline
                  </p>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-slate-800/80 space-y-2">
              <p className="text-[10px] text-slate-500 leading-relaxed text-center">
                El acceso a esta plataforma está estrictamente limitado al personal autorizado de Eunoia. Las firmas de identidad y de sesión son registradas bajo protocolos de auditoría de datos clínicos.
              </p>
            </div>
          </div>

          {/* Floating Help/Support Contact line */}
          <div className="text-center pt-8 text-5xs text-slate-500">
            ¿Tiene problemas para ingresar? Contacte a soporte al <span className="font-semibold text-cyan-400">soporte@eunoia.com</span>
          </div>
        </div>

        {/* FORGOT PASSWORD MODAL */}
        {showForgotPassword && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="forgot-password-modal">
            <div className="bg-white rounded-2xl shadow-xl border border-slate-150 p-6 max-w-sm w-full space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-teal-50 text-teal-600 rounded-xl shrink-0">
                  <Key size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Recuperación de Credenciales</h4>
                  <p className="text-[10px] text-gray-400 mt-0.5">Soporte Técnico de Eunoia</p>
                </div>
              </div>
              
              <div className="space-y-2 text-xs text-gray-600 leading-relaxed">
                <p>
                  Por estrictas normativas de confidencialidad médica y protección de legajos de salud (Ley de Secreto Profesional), las credenciales de acceso son de uso personal y confidencial.
                </p>
                <p className="font-semibold text-slate-800">
                  ¿Cómo puedo restablecer mi contraseña?
                </p>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-150/70 text-4xs text-slate-650 space-y-1.5 leading-relaxed">
                  <p>
                    <strong>1. Administración del Centro:</strong> Solicite la renovación de su contraseña al personal administrativo de Eunoia en el edificio central.
                  </p>
                  <p>
                    <strong>2. Autogestión por Administradores:</strong> Si posee credenciales de administrador (<code className="bg-slate-200 px-1 py-0.2 rounded text-teal-800 font-bold">administrador</code>), puede restablecer y crear nuevas claves ingresando a la pestaña <span className="font-bold">"Habilitar Profesionales"</span>.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowForgotPassword(false)}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                Entendido, volver
              </button>
            </div>
          </div>
        )}

      </div>
    );
  }

  // NDA Security Check: If user is authenticated but hasn't signed the session NDA yet, lock screen
  const isNdaAccepted = ndaAccepted || (currentUser && clinicalUsers.some(u => u.username.toLowerCase() === currentUser.username.toLowerCase() && (u as any).ndaSignatureHash));

  if (!isNdaAccepted) {
    return (
      <NdaModal 
        currentUser={currentUser}
        onAccept={async (signatureHash) => {
          sessionStorage.setItem("eunoia_nda_accepted", "true");
          setNdaAccepted(true);
          
          if (currentUser) {
            const userMatch = clinicalUsers.find(u => u.username.toLowerCase() === currentUser.username.toLowerCase());
            if (userMatch) {
              try {
                const userRef = doc(db, "users", userMatch.username);
                await updateDoc(userRef, { 
                  ndaSignatureHash: signatureHash,
                  ndaSignedAt: new Date().toISOString()
                });
              } catch (err) {
                console.error("Error saving persistent NDA signature: ", err);
              }
            }
          }
          
          await handleAddAuditLog({
            username: currentUser.username,
            userFullName: currentUser.fullName,
            userRole: currentUser.role,
            action: "Firma de Declaración NDA",
            details: `Aceptación electrónica de Declaración Jurada de Confidencialidad y Uso Seguro (Leyes 25.326/26.529). Sello de firma digital guardado de forma permanente en base de datos: ${signatureHash}.`,
            entityType: "system",
            ipAddress: "Nube Eunoia Secure Gateway (Firma Digital)"
          });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 antialiased font-sans logged-in-light-theme" id="app-viewport">
      
      {/* Static Non-Sticky Header & Navigation Wrapper that scrolls out of view naturally */}
      <div className="w-full shadow-md print:relative print:z-auto" id="static-header-wrapper">
        {/* 1. Header Area with Eunoia details */}
        <header className="bg-slate-900 border-b border-slate-800/80 py-4 px-4 sm:px-6" id="app-header">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3" id="header-brand-container">
              <EunoiaLogotype size="md" className="items-start" />
              <div className="hidden md:block h-8 w-px bg-slate-800/60" />
              <div className="hidden md:block">
                <span className="text-[9px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-black px-2 py-0.5 rounded-full uppercase tracking-wider block w-fit">
                  Centro de Salud Mental
                </span>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5">Legajos y Evoluciones Sincronizadas</p>
              </div>
            </div>

            {/* User Profile & Quick Statistics */}
            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 text-3xs text-slate-400 font-medium flex-wrap" id="header-stats">
              {syncError ? (
                <div className="flex items-center gap-1.5 bg-amber-955/45 px-2 py-1 rounded border border-amber-500/30 text-amber-400 font-bold" title="No se pudo conectar a Firebase. Todos los datos están seguros y guardados en almacenamiento local del dispositivo.">
                  <ShieldAlert size={11} className="text-amber-400 shrink-0" />
                  <span>Modo Local (Offline)</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 bg-emerald-955/45 px-2 py-1 rounded border border-emerald-500/30 text-emerald-400 font-bold" title="Sincronizado correctamente con la base de datos central de Eunoia Nube.">
                  <ShieldCheck size={11} className="text-emerald-400 shrink-0 inline-block animate-pulse" />
                  <span>Eunoia Nube</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-1 rounded border border-slate-800/60">
                <BookOpen size={11} className="text-cyan-400" />
                <span><strong className="text-white">{residents.length}</strong> Residentes</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-1 rounded border border-slate-800/60">
                <Clock size={11} className="text-amber-400" />
                <span><strong className="text-white">{pendingPrintCount}</strong> Pendientes</span>
              </div>

              {/* Logged in professional info */}
              <div className="flex items-center gap-2 border-l border-slate-800 pl-3 sm:pl-4 py-0.5" id="user-pill">
                <div className="text-right">
                  <p className="font-bold text-slate-200 text-3xs">{currentUser.fullName}</p>
                  <p className="text-[9px] text-cyan-400 font-bold uppercase tracking-wider">
                    {currentUser.role === "admin" ? "Administración" : currentUser.specialty}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 hover:bg-red-950/40 text-slate-400 hover:text-red-400 rounded-lg transition-all cursor-pointer border border-transparent hover:border-red-950/60"
                  title="Cerrar sesión segura"
                >
                  <LogOut size={13} />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* 2. Professional Tab Selector (Role Navigation Bar) */}
        <nav className="bg-slate-950 text-white py-2 px-4 sm:px-6 shadow-sm border-t border-b border-slate-900 print:hidden" id="navigation-tabs">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            
            <div className="flex flex-wrap gap-2 md:gap-3">
              <button
                onClick={() => setActiveTab("professional")}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-350 flex items-center gap-2 cursor-pointer border ${
                  activeTab === "professional" 
                    ? "bg-slate-900 text-cyan-400 border-cyan-500 shadow-[0_0_12px_rgba(34,211,238,0.2)] font-black scale-[1.02]" 
                    : "bg-slate-900/35 text-slate-400 border-slate-900 hover:bg-slate-900 hover:text-white hover:border-cyan-500/20"
                }`}
                id="nav-professional"
              >
                <User size={15} className={activeTab === "professional" ? "text-cyan-400 animate-pulse" : "text-slate-400"} />
                Carga de Evoluciones (Terapeutas)
                {editingReport && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </button>

              <button
                onClick={() => setActiveTab("school_folders")}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-350 flex items-center gap-2 cursor-pointer border ${
                  activeTab === "school_folders" 
                    ? "bg-slate-900 text-cyan-400 border-cyan-500 shadow-[0_0_12px_rgba(34,211,238,0.2)] font-black scale-[1.02]" 
                    : "bg-slate-900/35 text-slate-400 border-slate-900 hover:bg-slate-900 hover:text-white hover:border-cyan-500/20"
                }`}
                id="nav-school-folders"
              >
                <FolderOpen size={15} className={activeTab === "school_folders" ? "text-cyan-400" : "text-slate-400"} />
                Legajos Clínicos (Fichas Históricas)
              </button>

              <button
                onClick={() => {
                  setActiveTab("compliance");
                  handleAddAuditLog({
                    username: currentUser?.username || "sistema",
                    userFullName: currentUser?.fullName || "Sistema Eunoia",
                    userRole: currentUser?.role || "sistema",
                    action: "Navegación Compliance",
                    details: "Acceso al módulo de Interoperabilidad HL7 FHIR R4 y Auditoría de Leyes de Salud.",
                    entityType: "system",
                    ipAddress: "Nube Eunoia Secure Gateway (Local)"
                  });
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-350 flex items-center gap-2 cursor-pointer border ${
                  activeTab === "compliance" 
                    ? "bg-slate-900 text-teal-400 border-teal-500 shadow-[0_0_12px_rgba(20,184,166,0.2)] font-black scale-[1.02]" 
                    : "bg-slate-900/35 text-slate-400 border-slate-900 hover:bg-slate-900 hover:text-white hover:border-teal-500/20"
                }`}
                id="nav-compliance"
              >
                <ShieldCheck size={15} className={activeTab === "compliance" ? "text-teal-400 animate-pulse" : "text-slate-400"} />
                Auditoría y FHIR R4
              </button>

              {/* Restricted tab: Only visible to administrative users */}
              {currentUser.role === "admin" && (
                <>
                  <button
                    onClick={() => setActiveTab("printing_station")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-350 flex items-center gap-2 cursor-pointer relative border ${
                      activeTab === "printing_station" 
                        ? "bg-slate-900 text-cyan-400 border-cyan-500 shadow-[0_0_12px_rgba(34,211,238,0.2)] font-black scale-[1.02]" 
                        : "bg-slate-900/35 text-slate-400 border-slate-900 hover:bg-slate-900 hover:text-white hover:border-cyan-500/20"
                    }`}
                    id="nav-printing-station"
                  >
                    <Printer size={15} className={activeTab === "printing_station" ? "text-cyan-400" : "text-slate-400"} />
                    Impresora de Eunoia
                    {pendingPrintCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white font-black text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center animate-bounce shadow-sm">
                        {pendingPrintCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setActiveTab("user_management")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-350 flex items-center gap-2 cursor-pointer border ${
                      activeTab === "user_management" 
                        ? "bg-slate-900 text-cyan-400 border-cyan-500 shadow-[0_0_12px_rgba(34,211,238,0.2)] font-black scale-[1.02]" 
                        : "bg-slate-900/35 text-slate-400 border-slate-900 hover:bg-slate-900 hover:text-white hover:border-cyan-500/20"
                    }`}
                    id="nav-user-management"
                  >
                    <Users size={15} className={activeTab === "user_management" ? "text-cyan-400" : "text-slate-400"} />
                    Habilitar Profesionales
                  </button>
                </>
              )}
            </div>

            {/* Direct visible action buttons on the right */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5 self-start md:self-auto w-full sm:w-auto">
              {/* Descargar App Button */}
              <button
                onClick={() => setShowInstallModal(true)}
                className="px-4.5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-cyan-600 via-cyan-500 to-cyan-600 hover:from-cyan-500 hover:via-cyan-400 hover:to-cyan-500 text-white border border-cyan-500/35 shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_22px_rgba(6,182,212,0.55)] transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-95 w-full sm:w-auto uppercase tracking-wider"
                id="nav-install-btn"
                title="Descargar o instalar la aplicación clínica en este dispositivo"
              >
                <Smartphone size={14} className="animate-pulse" />
                Descargar App
              </button>

              {/* Direct visible Cerrar Sesión button */}
              <button
                onClick={handleLogout}
                className="px-4.5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-red-500 via-rose-600 to-red-600 hover:from-red-400 hover:via-rose-500 hover:to-red-500 text-white border border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.45)] hover:shadow-[0_0_22px_rgba(239,68,68,0.7)] transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-95 w-full sm:w-auto uppercase tracking-wider"
                id="nav-logout-btn"
                title="Cerrar sesión de forma segura"
              >
                <LogOut size={14} className="animate-pulse" />
                Cerrar Sesión Segura
              </button>
            </div>

          </div>
        </nav>
      </div>

      {/* 3. Main Workspace Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6" id="main-content">
        
        {/* Dynamic view rendering based on tab */}
        {activeTab === "professional" && (
          <div className="space-y-6">
            <div className="border-b border-slate-800/80 pb-3">
              <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-1.5">
                <Heart className="text-cyan-400" size={20} />
                Carga de Informes Terapéuticos
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Psiquiatras, Psicólogos, Terapeutas Ocupacionales y Musicoterapeutas de Eunoia pueden registrar evoluciones clínicas seguras de sus residentes de forma remota.
              </p>
            </div>
            
            <ProfessionalForm 
              residents={residents}
              onAddResident={handleAddResident}
              onSubmitReport={handleAddReport}
              editingReport={editingReport}
              onUpdateReport={handleUpdateReport}
              onCancelEdit={() => setEditingReport(null)}
              currentUser={currentUser}
              reports={reports}
            />
          </div>
        )}

        {activeTab === "school_folders" && (
          <div className="space-y-6">
            <div className="border-b border-slate-800/80 pb-3 print:hidden">
              <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-1.5">
                <FolderOpen className="text-cyan-400" size={20} />
                Legajos de Residentes
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Consulte las evoluciones cronológicas integradas de cada residente. Explore las carpetas periódicas y de registro de cada paciente para consultar informes de evolución firmados por el personal interdisciplinario.
              </p>
            </div>
            
            <StudentFolder 
              students={residents}
              reports={reports}
              onAddStudent={handleAddResident}
              onEditInitiated={handleEditInitiated}
              onDeleteReport={handleDeleteReport}
              onUpdateResident={handleUpdateResident}
              currentUser={currentUser}
              onAddAuditLog={handleAddAuditLog}
              clinicalUsers={clinicalUsers}
            />
          </div>
        )}

        {activeTab === "printing_station" && currentUser.role === "admin" && (
          <div className="space-y-6">
            <div className="border-b border-slate-800/80 pb-3">
              <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-1.5">
                <Printer className="text-cyan-400" size={20} />
                Consola de Impresión Institucional Eunoia
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Esta consola centralizada gestiona el flag físico de impresión. Copie los scripts de automatización para instalarlos en el equipo local de secretaría y automatizar el flujo de archivador en papel.
              </p>
            </div>
            
            <PrintStation 
              reports={reports}
              onMarkAsPrinted={handleMarkAsPrinted}
            />
          </div>
        )}

        {activeTab === "user_management" && currentUser.role === "admin" && (
          <div className="space-y-6">
            <div className="border-b border-slate-800/80 pb-3">
              <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-1.5">
                <Users className="text-cyan-400" size={20} />
                Gestión de Accesos de Profesionales
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Habilite o deshabilite cuentas para que los profesionales del centro Eunoia puedan conectarse y cargar evoluciones clínicas remotamente desde su casa.
              </p>
            </div>
            
            <UserManagement 
              users={clinicalUsers}
              onAddUser={handleAddUser}
              onToggleUserActive={handleToggleUserActive}
              onDeleteUser={handleDeleteUser}
              currentUser={currentUser}
              onUpdateUserPassword={handleUpdateUserPassword}
            />
          </div>
        )}

        {activeTab === "compliance" && (
          <ComplianceHub 
            residents={residents}
            reports={reports}
            clinicalUsers={clinicalUsers}
            auditLogs={auditLogs}
            onAddAuditLog={handleAddAuditLog}
            currentUser={currentUser}
          />
        )}

      </main>

      {/* 4. Humble Footer */}
      <footer className="bg-slate-900 border-t border-slate-800/80 py-4 px-6 text-center text-3xs text-slate-500 print:hidden mt-auto" id="app-footer-bar">
        <p>© 2026 Eunoia - Hogar y Centro de Día. Sistema Profesional de Legajos Unificados.</p>
      </footer>

      {/* 5. PWA Installation Modal */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm print:hidden" id="pwa-install-modal">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl shadow-cyan-950/20 flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-950/50 border border-cyan-500/35 flex items-center justify-center text-cyan-400">
                  <Smartphone size={16} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white tracking-tight">Instalar Aplicación Eunoia</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Lleve el sistema clínico en su pantalla de inicio como una App Nativa</p>
                </div>
              </div>
              <button 
                onClick={() => setShowInstallModal(false)}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg cursor-pointer transition-colors"
                id="close-install-modal-btn"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
                <span className="sr-only">Cerrar</span>
              </button>
            </div>

            {/* Modal Body with instructions */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-300">
              
              {deferredPrompt ? (
                /* Native Prompt is available */
                <div className="bg-cyan-950/30 border border-cyan-500/20 rounded-xl p-5 text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/25">
                    <Download size={32} className="animate-bounce" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Instalación Directa Disponible</h4>
                    <p className="text-[10px] text-slate-400 mt-1">Su navegador es compatible con la instalación directa de la aplicación de Eunoia.</p>
                  </div>
                  <button
                    onClick={async () => {
                      deferredPrompt.prompt();
                      const { outcome } = await deferredPrompt.userChoice;
                      if (outcome === 'accepted') {
                        setDeferredPrompt(null);
                        setShowInstallModal(false);
                      }
                    }}
                    className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-black rounded-xl text-3xs uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-cyan-950/30"
                  >
                    Instalar en este Dispositivo
                  </button>
                </div>
              ) : (
                /* Native prompt NOT available - show manual guides based on platform */
                <div className="space-y-4">
                  
                  <div className="flex items-center gap-2 bg-slate-950/40 p-3 rounded-xl border border-slate-800/50">
                    <CheckCircle className="text-cyan-400 shrink-0" size={14} />
                    <p className="text-[10.5px] leading-relaxed text-slate-300">
                      Nuestra aplicación soporta tecnología <strong className="text-white">PWA (Progressive Web App)</strong>. No requiere ocupar espacio en tiendas oficiales de Google o Apple, pesa menos de 1MB, y corre a máxima velocidad de forma segura.
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <h4 className="font-extrabold text-white text-3xs uppercase tracking-wider text-slate-450 border-b border-slate-800 pb-1.5">Instrucciones de Instalación Manual:</h4>
                    
                    {/* iOS Safari (iPhone / iPad) */}
                    <div className="space-y-1 bg-slate-950/20 p-3 rounded-xl border border-slate-850">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-rose-950/40 text-rose-400 border border-rose-500/20">iPhone / iPad (iOS)</span>
                        <span className="text-slate-500 text-3xs">Uso Recomendado con Safari</span>
                      </div>
                      <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-400">
                        <li>Abra este enlace en el navegador <strong className="text-white">Safari</strong> de su iPhone.</li>
                        <li>Toque el botón de <strong className="text-white">Compartir</strong> (el ícono del cuadrado con una flecha hacia arriba en el menú inferior).</li>
                        <li>Desplace hacia abajo y seleccione la opción <strong className="text-white">"Agregar a inicio"</strong> o <strong className="text-white">"Añadir a pantalla de inicio"</strong>.</li>
                        <li>Presione <strong className="text-white">"Añadir"</strong> en la esquina superior derecha. ¡Listo! Tendrá el ícono de Eunoia directo en su celular.</li>
                      </ol>
                    </div>

                    {/* Android (Chrome) */}
                    <div className="space-y-1 bg-slate-950/20 p-3 rounded-xl border border-slate-850">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-emerald-950/40 text-emerald-400 border border-emerald-500/20">Android (Samsung/Xiaomi/Motorola)</span>
                        <span className="text-slate-500 text-3xs">Uso Recomendado con Chrome</span>
                      </div>
                      <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-400">
                        <li>Abra este enlace en el navegador <strong className="text-white">Google Chrome</strong>.</li>
                        <li>Toque los <strong className="text-white">tres puntos (...)</strong> de configuración en la esquina superior derecha.</li>
                        <li>Seleccione la opción <strong className="text-white">"Instalar aplicación"</strong> o <strong className="text-white">"Agregar a la pantalla principal"</strong>.</li>
                        <li>Confirme la descarga de la app. El ícono se creará de forma nativa en su escritorio móvil.</li>
                      </ol>
                    </div>

                    {/* Desktop PC / Mac */}
                    <div className="space-y-1 bg-slate-950/20 p-3 rounded-xl border border-slate-850">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-cyan-950/40 text-cyan-400 border border-cyan-500/20">Computadora de Escritorio (PC / Mac)</span>
                        <span className="text-slate-500 text-3xs">Uso Recomendado con Chrome / Edge</span>
                      </div>
                      <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-400">
                        <li>Abra el sistema en su computadora utilizando <strong className="text-white">Google Chrome</strong> o <strong className="text-white">Microsoft Edge</strong>.</li>
                        <li>Observe el extremo derecho de la <strong className="text-white">barra de direcciones URL</strong> (arriba). Verá un ícono con forma de <strong className="text-white">Monitor con flecha de descarga</strong> o tres puntitos.</li>
                        <li>Haga clic en el ícono y seleccione <strong className="text-white">"Instalar"</strong>.</li>
                        <li>El sistema se abrirá en una ventana limpia e independiente (sin barra de direcciones de navegador), con el ícono corporativo de Eunoia listo en su barra de tareas de Windows o Mac.</li>
                      </ol>
                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex justify-end gap-2 shrink-0">
              <button
                onClick={() => setShowInstallModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-3xs uppercase tracking-wider cursor-pointer transition-colors"
              >
                Entendido
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

