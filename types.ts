@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Space Grotesk", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

/* ==========================================
   HIGH-CONTRAST LIGHT THEME FOR LOGGED IN PORTAL
   ========================================== */

.logged-in-light-theme {
  background-color: #f8fafc !important; /* bg-slate-50 */
  color: #334155 !important; /* text-slate-700 */
}

/* Force dark header style for professional contrast with the brand logo */
.logged-in-light-theme #app-header {
  background-color: #0f172a !important; /* bg-slate-900 */
  border-bottom: 1px solid #1e293b !important;
  color: #f1f5f9 !important;
}

.logged-in-light-theme #app-header * {
  color: inherit;
}

.logged-in-light-theme #header-stats span, 
.logged-in-light-theme #header-stats strong {
  color: #e2e8f0 !important;
}

.logged-in-light-theme #header-stats div {
  background-color: #020617 !important;
  border-color: #1e293b !important;
}

.logged-in-light-theme #user-pill p {
  color: #f1f5f9 !important;
}

.logged-in-light-theme #user-pill p.text-cyan-400 {
  color: #22d3ee !important;
}

/* Nav tabs */
.logged-in-light-theme #navigation-tabs {
  background-color: #f1f5f9 !important; /* bg-slate-100 */
  border-bottom: 1px solid #e2e8f0 !important;
}

.logged-in-light-theme #navigation-tabs button {
  background-color: #ffffff !important;
  color: #475569 !important;
  border-color: #cbd5e1 !important;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important;
}

.logged-in-light-theme #navigation-tabs button:hover {
  background-color: #f8fafc !important;
  color: #0f172a !important;
  border-color: #94a3b8 !important;
}

/* Style active nav tabs */
.logged-in-light-theme #navigation-tabs button[class*="text-cyan-400"],
.logged-in-light-theme #navigation-tabs button[class*="bg-slate-900"] {
  background-color: #0f172a !important; /* Elegant dark active tab */
  color: #22d3ee !important;
  border-color: #0891b2 !important;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
}

.logged-in-light-theme #navigation-tabs button[class*="text-cyan-400"] svg,
.logged-in-light-theme #navigation-tabs button[class*="bg-slate-900"] svg {
  color: #22d3ee !important;
}

/* Title colors in light portal */
.logged-in-light-theme h2,
.logged-in-light-theme h3,
.logged-in-light-theme h4,
.logged-in-light-theme h5 {
  color: #0f172a !important; /* text-slate-900 */
}

/* Generic Card backgrounds (white + borders) */
.logged-in-light-theme .bg-slate-900 {
  background-color: #ffffff !important;
  border-color: #e2e8f0 !important;
  color: #334155 !important;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.02) !important;
}

.logged-in-light-theme p.text-slate-400,
.logged-in-light-theme span.text-slate-400,
.logged-in-light-theme div.text-slate-400 {
  color: #475569 !important; /* text-slate-600 */
}

/* Selected resident block left selector list */
.logged-in-light-theme .bg-cyan-950\/40 {
  background-color: #ecfeff !important; /* bg-cyan-50 */
  border-color: #22d3ee !important; /* border-cyan-400 */
  color: #0891b2 !important; /* text-cyan-700 */
}

.logged-in-light-theme .bg-cyan-950\/40 p {
  color: #0891b2 !important;
}

.logged-in-light-theme .bg-cyan-950 {
  background-color: #cffafe !important; /* cyan-100 */
  color: #0891b2 !important;
  border-color: #a5f3fc !important;
}

/* Text and Subtext colors inside panels */
.logged-in-light-theme .text-white {
  color: #0f172a !important; /* text-slate-900 */
}

.logged-in-light-theme .text-slate-100,
.logged-in-light-theme .text-slate-200,
.logged-in-light-theme .text-slate-300 {
  color: #1e293b !important; /* text-slate-800 */
}

/* Text area input for "Redactar" (make it purely white and high contrast) */
.logged-in-light-theme textarea,
.logged-in-light-theme input[type="text"],
.logged-in-light-theme input[type="date"],
.logged-in-light-theme select {
  background-color: #ffffff !important;
  color: #0f172a !important;
  border-color: #cbd5e1 !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05) !important;
}

.logged-in-light-theme textarea:focus,
.logged-in-light-theme input:focus,
.logged-in-light-theme select:focus {
  border-color: #06b6d4 !important; /* border-cyan-500 */
  outline: none !important;
  box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.15) !important;
}

/* Deep inputs like the text observations */
.logged-in-light-theme .bg-slate-950\/70,
.logged-in-light-theme .bg-slate-950\/40,
.logged-in-light-theme .bg-slate-950\/30,
.logged-in-light-theme .bg-slate-950\/50,
.logged-in-light-theme .bg-slate-950 {
  background-color: #f8fafc !important; /* bg-slate-50 */
  border-color: #cbd5e1 !important;
  color: #0f172a !important;
}

/* Form block numbers indicators */
.logged-in-light-theme .bg-cyan-950 {
  background-color: #ecfeff !important;
  color: #0891b2 !important;
  border-color: #22d3ee !important;
}

/* Folder structure for reports list */
.logged-in-light-theme .period-folder-card {
  background-color: #ffffff !important;
  border: 1px solid #cbd5e1 !important;
  border-left: 5px solid #0891b2 !important;
}

.logged-in-light-theme .period-folder-card:hover {
  background-color: #f8fafc !important;
  border-color: #0891b2 !important;
}

/* Patient records lists styling */
.logged-in-light-theme .report-card-inner {
  background-color: #ffffff !important;
  border: 1px solid #cbd5e1 !important;
}

/* Fix clinical diagnostics sky/cyan highlight on light background */
.logged-in-light-theme .text-cyan-450 {
  color: #0891b2 !important;
  font-weight: 700 !important;
}

/* Printer action triggers button colors */
.logged-in-light-theme #print-folder-btn {
  background-color: #ecfeff !important;
  color: #0891b2 !important;
  border-color: #a5f3fc !important;
}

.logged-in-light-theme #print-folder-btn:hover {
  background-color: #cffafe !important;
}

/* Terminal style code snippets on printer workstation */
.logged-in-light-theme .bg-slate-950.font-mono {
  background-color: #0f172a !important; /* Maintain dark slate for console view since it reads better */
  color: #38bdf8 !important;
}

.logged-in-light-theme .bg-slate-950.font-mono * {
  color: inherit;
}

/* ==========================================
   PRISTINE PRINT STYLES FOR CLINICAL SHEETS
   ========================================== */
@media print {
  /* Hide all elements on the body by default */
  body * {
    visibility: hidden !important;
  }

  /* Make only the designated printable wrappers and their children visible */
  #print-single-report-container, 
  #print-single-report-container *,
  #print-folder-container,
  #print-folder-container *,
  #print-folder-sheet,
  #print-folder-sheet * {
    visibility: visible !important;
  }

  /* Absolute position the printable sheets to top left to avoid blank pages and spacing issues */
  #print-single-report-container,
  #print-folder-container {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    background: white !important;
  }

  /* Ensure maximum color contrast and crisp borders for physically printed sheets */
  body, html {
    background-color: #ffffff !important;
    color: #000000 !important;
  }

  #single-report-print-sheet,
  #print-folder-sheet {
    box-shadow: none !important;
    border: 1px solid #000000 !important;
    background-color: #ffffff !important;
    color: #000000 !important;
    margin: 0 !important;
    padding: 20px !important;
    width: 100% !important;
  }

  #single-report-print-sheet *,
  #print-folder-sheet * {
    color: #000000 !important;
    border-color: #000000 !important;
  }

  /* Prevent page breaks inside signature blocks */
  .break-inside-avoid {
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }
}
