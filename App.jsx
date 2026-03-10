import { useState, useMemo } from "react";

const tg = window.Telegram?.WebApp;
if (tg) { tg.expand(); tg.ready(); }

const C = {
  bg:"#050d1a", bg2:"#07111f", panel:"#0c1c30", panel2:"#0f2238",
  border:"rgba(30,120,200,.13)", border2:"rgba(30,120,200,.26)", border3:"rgba(30,120,200,.5)",
  blue:"#1e78c8", lblue:"#4da3e8", cyan:"#00d4ff",
  green:"#00e676", amber:"#ffb300", red:"#ff4444",
  white:"#d0e4f4", dim:"#2a4a6a", muted:"#4a7090",
};
const MONO = "'Space Mono',monospace";
const BEBAS = "'Bebas Neue',cursive";

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Mono:wght@400;700&family=DM+Sans:wght@300;400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body,#root{height:100%;overflow:hidden}
body{background:#050d1a;color:#d0e4f4;font-family:'DM Sans',sans-serif;font-weight:300;-webkit-font-smoothing:antialiased}
::-webkit-scrollbar{width:3px}::-webkit-scrollbar-track{background:#07111f}::-webkit-scrollbar-thumb{background:#1a3050}
input,select{appearance:none;-webkit-appearance:none;outline:none}
button{cursor:pointer}
@keyframes up{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@keyframes fillbar{from{width:0}to{width:var(--w)}}
`;

// ── FLAG DEFINITIONS ─────────────────────────────────────────────────────────
const FLAGS = [
  {
    id: "passport",
    icon: "🛂",
    title: "BANDERA 1 — PASAPORTE",
    subtitle: "Ciudadanía / documento de viaje",
    description: "Tu pasaporte determina la movilidad global. Ideal: 2+ ciudadanías en diferentes bloques geopolíticos.",
    maxScore: 20,
    questions: [
      {
        id: "passport_count",
        label: "¿Cuántos pasaportes tenés?",
        type: "select",
        options: [
          { value: 0, label: "Solo 1 pasaporte", score: 0 },
          { value: 8, label: "2 pasaportes", score: 8 },
          { value: 15, label: "3 pasaportes", score: 15 },
          { value: 20, label: "4+ pasaportes", score: 20 },
        ],
      },
      {
        id: "passport_power",
        label: "¿Tu pasaporte más fuerte accede sin visa a...?",
        type: "select",
        options: [
          { value: 0, label: "Menos de 50 países", score: 0 },
          { value: 3, label: "50–100 países", score: 3 },
          { value: 7, label: "100–150 países", score: 7 },
          { value: 10, label: "150–180 países", score: 10 },
          { value: 12, label: "180+ países (UE/US/JP)", score: 12 },
        ],
      },
      {
        id: "passport_diversity",
        label: "¿Tus ciudadanías cubren bloques geopolíticos distintos?",
        type: "select",
        options: [
          { value: 0, label: "No / solo un bloque", score: 0 },
          { value: 4, label: "Sí, 2 bloques distintos", score: 4 },
          { value: 8, label: "Sí, 3+ bloques", score: 8 },
        ],
      },
    ],
  },
  {
    id: "residence",
    icon: "🏠",
    title: "BANDERA 2 — RESIDENCIA",
    subtitle: "Donde vivís legalmente",
    description: "Tu residencia fiscal y legal. Ideal: país de baja tributación, sin obligación mundial, sistema territorial.",
    maxScore: 20,
    questions: [
      {
        id: "res_tax_system",
        label: "Sistema fiscal de tu país de residencia",
        type: "select",
        options: [
          { value: 0, label: "Mundial estricto (worldwide)", score: 0 },
          { value: 5, label: "Mundial con créditos/convenios", score: 5 },
          { value: 12, label: "Territorial (solo fuente local)", score: 12 },
          { value: 18, label: "0% IRPF (UAE, Monaco, Bahamas…)", score: 18 },
          { value: 20, label: "No tengo residencia fiscal establecida", score: 20 },
        ],
      },
      {
        id: "res_days",
        label: "¿Cuántos días al año pasás en tu país de residencia?",
        type: "select",
        options: [
          { value: 0, label: "Menos de 60 días", score: 0 },
          { value: 2, label: "60–120 días", score: 2 },
          { value: 0, label: "121–182 días", score: 0 },
          { value: -5, label: "183+ días (residente fiscal obligado)", score: -5 },
        ],
      },
      {
        id: "res_nomad_visa",
        label: "¿Tu residencia tiene visa nómada o permite trabajo remoto?",
        type: "select",
        options: [
          { value: 0, label: "No / sin opción", score: 0 },
          { value: 3, label: "Sí, visa nómada disponible", score: 3 },
          { value: 5, label: "Residencia permanente + no-dom scheme", score: 5 },
        ],
      },
    ],
  },
  {
    id: "business",
    icon: "🏢",
    title: "BANDERA 3 — EMPRESA",
    subtitle: "Estructura empresarial",
    description: "Donde está registrada tu empresa. Ideal: jurisdicción de baja tributación, protección de activos, fácil banking.",
    maxScore: 20,
    questions: [
      {
        id: "biz_exists",
        label: "¿Tenés empresa registrada?",
        type: "select",
        options: [
          { value: 0, label: "No, trabajo como persona física", score: 0 },
          { value: 5, label: "Sí, en mi país de residencia/origen", score: 5 },
          { value: 12, label: "Sí, en país de baja tributación", score: 12 },
          { value: 18, label: "Sí, en freezone / territorial (UAE, EE, GE…)", score: 18 },
          { value: 20, label: "Múltiples empresas en distintas jurisdicciones", score: 20 },
        ],
      },
      {
        id: "biz_tax",
        label: "Tasa corporativa efectiva de tu empresa",
        type: "select",
        options: [
          { value: 0, label: "Más del 25%", score: 0 },
          { value: 4, label: "15–25%", score: 4 },
          { value: 8, label: "5–15%", score: 8 },
          { value: 12, label: "Menos del 5%", score: 12 },
          { value: 15, label: "0% (freezone, Virtual Zone, no distribuyo)", score: 15 },
        ],
      },
      {
        id: "biz_banking",
        label: "¿Tu empresa tiene cuenta bancaria internacional?",
        type: "select",
        options: [
          { value: 0, label: "No / solo cuenta local", score: 0 },
          { value: 3, label: "Sí, cuenta en 1 banco internacional", score: 3 },
          { value: 5, label: "Sí, cuentas en 2+ países distintos", score: 5 },
        ],
      },
    ],
  },
  {
    id: "banking",
    icon: "🏦",
    title: "BANDERA 4 — BANKING",
    subtitle: "Cuentas bancarias y financieras",
    description: "Diversificación bancaria personal. Ideal: cuentas en 3+ países, acceso a USD/EUR/stablecoins, sin dependencia de un solo banco.",
    maxScore: 20,
    questions: [
      {
        id: "bank_count",
        label: "¿En cuántos países tenés cuentas bancarias?",
        type: "select",
        options: [
          { value: 0, label: "Solo en 1 país", score: 0 },
          { value: 5, label: "En 2 países", score: 5 },
          { value: 10, label: "En 3 países", score: 10 },
          { value: 15, label: "En 4+ países", score: 15 },
        ],
      },
      {
        id: "bank_fintech",
        label: "¿Usás fintechs internacionales?",
        type: "select",
        options: [
          { value: 0, label: "No", score: 0 },
          { value: 2, label: "Wise o Revolut (1 fintech)", score: 2 },
          { value: 4, label: "Wise + Revolut (2 fintechs)", score: 4 },
          { value: 5, label: "3+ fintechs internacionales", score: 5 },
        ],
      },
      {
        id: "bank_crypto",
        label: "¿Guardás parte de activos en crypto / stablecoins?",
        type: "select",
        options: [
          { value: 0, label: "No", score: 0 },
          { value: 2, label: "Menos del 10% de activos", score: 2 },
          { value: 4, label: "10–30% de activos", score: 4 },
          { value: 5, label: "Más del 30% en crypto/stables", score: 5 },
        ],
      },
      {
        id: "bank_usd",
        label: "¿Podés recibir y enviar USD/EUR libremente?",
        type: "select",
        options: [
          { value: 0, label: "No, tengo restricciones de capital", score: 0 },
          { value: 3, label: "Con algunos límites o trámites", score: 3 },
          { value: 5, label: "Sí, sin restricciones", score: 5 },
        ],
      },
    ],
  },
  {
    id: "assets",
    icon: "💎",
    title: "BANDERA 5 — ACTIVOS",
    subtitle: "Inversiones y patrimonio",
    description: "Donde están guardados tus activos. Ideal: distribuidos en múltiples jurisdicciones, protegidos de confiscaciones y tipo de cambio.",
    maxScore: 10,
    questions: [
      {
        id: "assets_diversification",
        label: "¿Tus activos están distribuidos en múltiples países?",
        type: "select",
        options: [
          { value: 0, label: "No, todo en 1 país", score: 0 },
          { value: 3, label: "En 2 países", score: 3 },
          { value: 6, label: "En 3 países", score: 6 },
          { value: 8, label: "En 4+ países", score: 8 },
        ],
      },
      {
        id: "assets_currency",
        label: "¿En qué monedas están denominados principalmente?",
        type: "select",
        options: [
          { value: 0, label: "Solo moneda local inflacionaria", score: 0 },
          { value: 2, label: "Mayoría USD/EUR + algo local", score: 2 },
          { value: 4, label: "USD/EUR + crypto/BTC significativo", score: 4 },
          { value: 5, label: "Multi-divisa + hard assets (oro, inmuebles)", score: 5 },
        ],
      },
      {
        id: "assets_protection",
        label: "¿Tus activos tienen estructura de protección legal?",
        type: "select",
        options: [
          { value: 0, label: "No, todo a nombre personal", score: 0 },
          { value: 2, label: "Parcialmente (empresa o trust)", score: 2 },
          { value: 4, label: "Sí, estructura completa (trust/foundation/holding)", score: 4 },
        ],
      },
    ],
  },
  {
    id: "digital",
    icon: "🌐",
    title: "BANDERA 6 — PRESENCIA DIGITAL",
    subtitle: "Infraestructura online y privacidad",
    description: "Tu identidad y negocios digitales. Ideal: dominio propio, VPN, infraestructura offshore, sin dependencia de plataformas de un solo país.",
    maxScore: 10,
    questions: [
      {
        id: "dig_privacy",
        label: "¿Usás herramientas de privacidad digital?",
        type: "select",
        options: [
          { value: 0, label: "No / solo servicios normales", score: 0 },
          { value: 2, label: "VPN básico", score: 2 },
          { value: 4, label: "VPN + email cifrado + 2FA", score: 4 },
          { value: 6, label: "Stack completo (Proton, Signal, hardware wallet)", score: 6 },
        ],
      },
      {
        id: "dig_income",
        label: "¿Tus ingresos pueden recibirse desde cualquier país?",
        type: "select",
        options: [
          { value: 0, label: "No, dependo de sistema bancario local", score: 0 },
          { value: 2, label: "Parcialmente (Wise + algún banco local)", score: 2 },
          { value: 4, label: "Sí, recibo en múltiples divisas/países + crypto", score: 4 },
        ],
      },
    ],
  },
];

// ── SCORING & RECOMMENDATIONS ────────────────────────────────────────────────
const RECOMMENDATIONS = {
  passport: [
    { condition: a => a.passport_count <= 0, priority: "🔴", text: "Obtén una segunda ciudadanía — Paraguay (inversión $40k), Georgia, Portugal NHR o Dominica ($100k) son puntos de entrada. Es tu bandera más crítica." },
    { condition: a => a.passport_power <= 3, priority: "🟡", text: "Tu pasaporte tiene movilidad limitada. Prioriza ciudadanía UE (Portugal, Rumanía vía ascendencia) para acceso a 180+ países sin visa." },
    { condition: a => a.passport_diversity <= 0 && a.passport_count >= 8, priority: "🟡", text: "Tus ciudadanías están en el mismo bloque geopolítico. Diversifica con un pasaporte en región distinta (LATAM + UE, o LATAM + Caribe)." },
  ],
  residence: [
    { condition: a => a.res_tax_system <= 0, priority: "🔴", text: "Estás en sistema mundial — todos tus ingresos globales tributan. Considera cambiar residencia a Georgia, Paraguay, UAE o Malta (non-dom). Mayor palanca de ahorro." },
    { condition: a => a.res_days <= -5, priority: "🔴", text: "183+ días en un país = residente fiscal obligatorio. Reorganiza tu ruta para bajar de 183 días o establece residencia fiscal en país de baja tributación antes." },
    { condition: a => a.res_days === 0 && a.res_tax_system >= 12, priority: "🟢", text: "Buena configuración. Asegúrate de mantener pruebas documentales de tu centro de vida fuera del país de alto impuesto." },
  ],
  business: [
    { condition: a => a.biz_exists <= 0, priority: "🔴", text: "Trabajar como persona física es la configuración más cara. Crea una empresa: Georgia OÜ online en 1 día ($50), o UAE Freezone desde $1.500. Ahorro fiscal inmediato." },
    { condition: a => a.biz_exists === 5 && a.biz_tax >= 4, priority: "🟡", text: "Tu empresa está en tu país de residencia/origen — probablemente pagás 25%+. Considera redomiciliar o crear una nueva en Estonia, Georgia o UAE Freezone." },
    { condition: a => a.biz_banking <= 0, priority: "🟡", text: "Sin cuenta bancaria internacional tu empresa tiene punto único de fallo. Abre cuenta en Mercury (US), Wise Business, o banco UAE/Georgia." },
  ],
  banking: [
    { condition: a => a.bank_count <= 0, priority: "🔴", text: "Todo en un solo país es riesgo total: congelamiento, corralito, controles de capital. Abre cuenta en al menos 2 países distintos esta semana." },
    { condition: a => a.bank_fintech <= 0, priority: "🟡", text: "Wise y Revolut son esenciales para el nómada. Wise: mejor para transferencias internacionales. Revolut: mejor para gastos diarios en múltiples divisas. Ambos gratis." },
    { condition: a => a.bank_crypto <= 0, priority: "🟡", text: "Sin exposición a crypto sos 100% dependiente del sistema bancario. USDT/USDC en wallet propia es el 'colchón' del nómada — accesible desde cualquier país." },
    { condition: a => a.bank_usd <= 0, priority: "🔴", text: "Restricciones de capital te hacen vulnerable. Si estás en LATAM, abre cuenta en Uruguay, Paraguay o USA (Mercury/Relay) para tener USD libre." },
  ],
  assets: [
    { condition: a => a.assets_diversification <= 0, priority: "🔴", text: "Todos los activos en un país = riesgo de confiscación, inflación o cierre de mercados. Distribuí en al menos 2 jurisdicciones distintas." },
    { condition: a => a.assets_currency <= 0, priority: "🔴", text: "Activos en moneda local inflacionaria destruyen patrimonio. Dolarizá o euroizá: cuentas USD, ETFs en brokers internacionales, BTC/USDT como reserva." },
    { condition: a => a.assets_protection <= 0, priority: "🟡", text: "Activos a nombre personal son vulnerables. Una empresa holding simple (UAE, BVI, Panama) separa patrimonio personal de responsabilidad empresarial." },
  ],
  digital: [
    { condition: a => a.dig_privacy <= 0, priority: "🟡", text: "Sin privacidad digital sos rastreable y vulnerable. Stack básico gratuito: ProtonMail + Mullvad VPN + Bitwarden. Instálalos hoy." },
    { condition: a => a.dig_income <= 0, priority: "🟡", text: "Si tu cobro depende de un solo sistema bancario local, cualquier bloqueo para tu negocio. Diversificá: Wise + Stripe + USDT como backup." },
  ],
};

function getRecommendations(answers) {
  const recs = [];
  for (const [flagId, rules] of Object.entries(RECOMMENDATIONS)) {
    for (const rule of rules) {
      if (rule.condition(answers)) {
        recs.push({ flagId, priority: rule.priority, text: rule.text });
      }
    }
  }
  // Sort: red first, then yellow, then green
  return recs.sort((a, b) => {
    const order = { "🔴": 0, "🟡": 1, "🟢": 2 };
    return (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
  });
}

function calcFlagScore(answers, flag) {
  let score = 0;
  for (const q of flag.questions) {
    const val = answers[q.id];
    if (val !== undefined && val !== null) {
      const opt = q.options.find(o => o.value === val);
      if (opt) score += opt.score;
    }
  }
  return Math.max(0, Math.min(score, flag.maxScore));
}

function scoreLabel(pct) {
  if (pct >= 90) return { l: "ELITE", c: C.cyan };
  if (pct >= 75) return { l: "AVANZADO", c: C.green };
  if (pct >= 55) return { l: "INTERMEDIO", c: C.amber };
  if (pct >= 35) return { l: "BÁSICO", c: "#ff8c00" };
  return { l: "EXPUESTO", c: C.red };
}

// ── UI COMPONENTS ─────────────────────────────────────────────────────────────
function ProgressBar({ value, max, color }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div style={{ height: 4, background: C.dim2 || "#1a3050", borderRadius: 2, overflow: "hidden", marginTop: 4 }}>
      <div style={{ height: "100%", width: `${pct}%`, background: color, transition: "width .6s ease", borderRadius: 2 }} />
    </div>
  );
}

function SelectQ({ q, value, onChange }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontFamily: MONO, fontSize: 8, color: C.muted, letterSpacing: ".14em", textTransform: "uppercase", marginBottom: 5 }}>{q.label}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {q.options.map(opt => {
          const sel = value === opt.value;
          return (
            <div key={opt.value} onClick={() => onChange(q.id, opt.value)}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 11px", background: sel ? `${C.blue}22` : C.bg2, border: `1px solid ${sel ? C.border3 : C.border}`, cursor: "pointer", transition: "all .15s" }}>
              <span style={{ fontFamily: MONO, fontSize: 9, color: sel ? C.white : C.muted }}>{opt.label}</span>
              <span style={{ fontFamily: MONO, fontSize: 8, color: opt.score > 0 ? C.green : opt.score < 0 ? C.red : C.dim, marginLeft: 8, flexShrink: 0 }}>
                {opt.score > 0 ? `+${opt.score}` : opt.score < 0 ? `${opt.score}` : "±0"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep] = useState(0);      // 0=intro, 1-6=flags, 7=results
  const [answers, setAnswers] = useState({});

  const currentFlag = FLAGS[step - 1];

  const flagScores = useMemo(() =>
    FLAGS.map(f => ({ ...f, score: calcFlagScore(answers, f), pct: (calcFlagScore(answers, f) / f.maxScore) * 100 })),
    [answers]
  );

  const totalScore = flagScores.reduce((s, f) => s + f.score, 0);
  const totalMax = FLAGS.reduce((s, f) => s + f.maxScore, 0);
  const totalPct = Math.round((totalScore / totalMax) * 100);
  const label = scoreLabel(totalPct);

  const recommendations = useMemo(() => getRecommendations(answers), [answers]);

  const setAnswer = (qId, val) => setAnswers(prev => ({ ...prev, [qId]: val }));

  const flagAnswered = (flag) => flag.questions.every(q => answers[q.id] !== undefined);
  const allAnswered = FLAGS.every(f => flagAnswered(f));

  // ── INTRO ──
  if (step === 0) return (
    <>
      <style>{CSS}</style>
      <div style={{ background: C.bg, height: "100vh", display: "flex", flexDirection: "column" }}>
        <div style={{ position: "fixed", inset: 0, backgroundImage: `linear-gradient(${C.border} 1px,transparent 1px),linear-gradient(90deg,${C.border} 1px,transparent 1px)`, backgroundSize: "40px 40px", pointerEvents: "none", zIndex: 0 }} />
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: 200, background: `radial-gradient(ellipse 80% 120% at 50% 0%,rgba(30,120,200,.09) 0%,transparent 70%)`, pointerEvents: "none", zIndex: 0 }} />
        <div style={{ position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 20px", gap: 0 }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🏴</div>
            <div style={{ fontFamily: BEBAS, fontSize: 28, letterSpacing: ".2em", color: C.white, lineHeight: 1.1, marginBottom: 8 }}>
              FLAG THEORY<br /><span style={{ color: C.blue }}>SCORE PERSONAL</span>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 9, color: C.muted, lineHeight: 1.8, maxWidth: 320, margin: "0 auto" }}>
              Evalúa tus 6 banderas y descubre qué optimizar para proteger tu patrimonio, reducir impuestos y maximizar libertad.
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
            {FLAGS.map((f, i) => (
              <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 10, background: C.panel, border: `1px solid ${C.border}`, padding: "10px 12px" }}>
                <span style={{ fontSize: 18 }}>{f.icon}</span>
                <div>
                  <div style={{ fontFamily: MONO, fontSize: 9, color: C.white, fontWeight: 700 }}>{f.title}</div>
                  <div style={{ fontFamily: MONO, fontSize: 7.5, color: C.muted }}>{f.subtitle}</div>
                </div>
                <div style={{ marginLeft: "auto", fontFamily: MONO, fontSize: 8, color: C.dim }}>{f.maxScore}pts</div>
              </div>
            ))}
          </div>
          <button onClick={() => setStep(1)}
            style={{ width: "100%", fontFamily: MONO, fontSize: 9, letterSpacing: ".25em", padding: "14px", background: C.blue, border: "none", color: "#fff", fontWeight: 700 }}>
            ▶ INICIAR DIAGNÓSTICO
          </button>
          <div style={{ fontFamily: MONO, fontSize: 7.5, color: C.dim, textAlign: "center", marginTop: 10 }}>~3 minutos · 100% privado · sin registro</div>
        </div>
      </div>
    </>
  );

  // ── RESULTS ──
  if (step === 7) return (
    <>
      <style>{CSS}</style>
      <div style={{ background: C.bg, height: "100vh", display: "flex", flexDirection: "column" }}>
        <div style={{ position: "fixed", inset: 0, backgroundImage: `linear-gradient(${C.border} 1px,transparent 1px),linear-gradient(90deg,${C.border} 1px,transparent 1px)`, backgroundSize: "40px 40px", pointerEvents: "none", zIndex: 0 }} />
        {/* NAV */}
        <div style={{ height: 46, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", background: "rgba(5,13,26,.97)", borderBottom: `1px solid ${C.border2}`, flexShrink: 0, position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: MONO, fontSize: 11, color: C.blue, fontWeight: 700 }}>◈</span>
            <span style={{ fontFamily: BEBAS, fontSize: 14, letterSpacing: ".2em" }}>FLAG THEORY <span style={{ color: C.blue }}>//</span> SCORE</span>
          </div>
          <button onClick={() => setStep(1)} style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: ".15em", padding: "5px 10px", border: `1px solid ${C.border2}`, background: "none", color: C.blue }}>← REDO</button>
        </div>

        <div style={{ position: "relative", zIndex: 1, flex: 1, overflowY: "auto", padding: "12px 14px 24px", animation: "up .3s ease" }}>

          {/* MASTER SCORE */}
          <div style={{ background: C.panel2, border: `1px solid ${C.border2}`, padding: "18px 16px", marginBottom: 10, textAlign: "center" }}>
            <div style={{ fontFamily: MONO, fontSize: 8, color: C.muted, letterSpacing: ".25em", marginBottom: 8 }}>TU FLAG THEORY SCORE</div>
            <div style={{ fontFamily: BEBAS, fontSize: 64, color: label.c, lineHeight: 1, letterSpacing: ".05em" }}>{totalPct}</div>
            <div style={{ fontFamily: MONO, fontSize: 9, color: label.c, letterSpacing: ".3em", marginBottom: 10 }}>{label.l}</div>
            <ProgressBar value={totalScore} max={totalMax} color={label.c} />
            <div style={{ fontFamily: MONO, fontSize: 8, color: C.dim, marginTop: 6 }}>{totalScore} / {totalMax} puntos</div>
          </div>

          {/* FLAG BREAKDOWN */}
          <div style={{ background: C.panel, border: `1px solid ${C.border}`, padding: "11px 12px", marginBottom: 8 }}>
            <div style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: ".22em", color: C.dim, textTransform: "uppercase", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.border}` }}>DESGLOSE POR BANDERA</div>
            {flagScores.map(f => {
              const sl = scoreLabel(f.pct);
              return (
                <div key={f.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontFamily: MONO, fontSize: 9 }}>{f.icon} {f.title.split("—")[1]?.trim()}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: MONO, fontSize: 7.5, color: sl.c, letterSpacing: ".1em" }}>{sl.l}</span>
                      <span style={{ fontFamily: MONO, fontSize: 9, color: sl.c, fontWeight: 700 }}>{f.score}/{f.maxScore}</span>
                    </div>
                  </div>
                  <ProgressBar value={f.score} max={f.maxScore} color={sl.c} />
                </div>
              );
            })}
          </div>

          {/* RECOMMENDATIONS */}
          <div style={{ background: C.panel, border: `1px solid ${C.border}`, padding: "11px 12px", marginBottom: 8 }}>
            <div style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: ".22em", color: C.dim, textTransform: "uppercase", marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${C.border}` }}>
              ACCIONES PRIORITARIAS · {recommendations.length} detectadas
            </div>
            {recommendations.length === 0 ? (
              <div style={{ fontFamily: MONO, fontSize: 9, color: C.green, textAlign: "center", padding: "12px 0" }}>✅ Configuración excelente — sin acciones críticas detectadas</div>
            ) : (
              recommendations.map((r, i) => (
                <div key={i} style={{ padding: "9px 10px", background: C.bg2, border: `1px solid ${C.border}`, marginBottom: 6, display: "flex", gap: 8 }}>
                  <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>{r.priority}</span>
                  <div>
                    <div style={{ fontFamily: MONO, fontSize: 7, color: C.dim, letterSpacing: ".15em", textTransform: "uppercase", marginBottom: 3 }}>
                      {FLAGS.find(f => f.id === r.flagId)?.title.split("—")[1]?.trim()}
                    </div>
                    <div style={{ fontFamily: MONO, fontSize: 8.5, color: C.muted, lineHeight: 1.7 }}>{r.text}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* NEXT STEPS */}
          <div style={{ background: `${C.blue}12`, border: `1px solid ${C.border2}`, padding: "11px 12px", marginBottom: 8 }}>
            <div style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: ".22em", color: C.lblue, textTransform: "uppercase", marginBottom: 8 }}>⚡ SIGUIENTE PASO RECOMENDADO</div>
            {totalPct < 35 && <div style={{ fontFamily: MONO, fontSize: 9, color: C.muted, lineHeight: 1.7 }}>Empieza por banking: abre Wise + Revolut esta semana (gratis, 10 minutos). Luego trabajá en segunda ciudadanía y estructura empresarial.</div>}
            {totalPct >= 35 && totalPct < 55 && <div style={{ fontFamily: MONO, fontSize: 9, color: C.muted, lineHeight: 1.7 }}>Tu prioridad es la estructura empresarial. Una empresa en Georgia (OÜ, $50, 1 día) o Estonia puede reducir tu carga fiscal hasta 0% inmediatamente.</div>}
            {totalPct >= 55 && totalPct < 75 && <div style={{ fontFamily: MONO, fontSize: 9, color: C.muted, lineHeight: 1.7 }}>Buen avance. Focalizá en diversificación de activos y segunda ciudadanía para completar las banderas faltantes. UAE Golden Visa o Portugal son las opciones más accesibles.</div>}
            {totalPct >= 75 && totalPct < 90 && <div style={{ fontFamily: MONO, fontSize: 9, color: C.muted, lineHeight: 1.7 }}>Configuración avanzada. Optimizá los detalles: estructura de holding para activos, 3er pasaporte en bloque distinto, y stack de privacidad digital completo.</div>}
            {totalPct >= 90 && <div style={{ fontFamily: MONO, fontSize: 9, color: C.cyan, lineHeight: 1.7 }}>🏆 Configuración elite. Mantené el sistema actualizado con cambios legislativos y revisá anualmente. Considera mentoring o consultoría para casos de borde.</div>}
          </div>

          <button onClick={() => setStep(1)}
            style={{ width: "100%", fontFamily: MONO, fontSize: 9, letterSpacing: ".2em", padding: "12px", background: "none", border: `1px solid ${C.border2}`, color: C.blue }}>
            ↺ REPETIR DIAGNÓSTICO
          </button>
        </div>
      </div>
    </>
  );

  // ── FLAG QUESTIONS ──
  const flag = FLAGS[step - 1];
  const flagScore = calcFlagScore(answers, flag);
  const progress = step / FLAGS.length;

  return (
    <>
      <style>{CSS}</style>
      <div style={{ background: C.bg, height: "100vh", display: "flex", flexDirection: "column" }}>
        <div style={{ position: "fixed", inset: 0, backgroundImage: `linear-gradient(${C.border} 1px,transparent 1px),linear-gradient(90deg,${C.border} 1px,transparent 1px)`, backgroundSize: "40px 40px", pointerEvents: "none", zIndex: 0 }} />
        {/* NAV */}
        <div style={{ height: 46, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", background: "rgba(5,13,26,.97)", borderBottom: `1px solid ${C.border2}`, flexShrink: 0, position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: MONO, fontSize: 11, color: C.blue, fontWeight: 700 }}>◈</span>
            <span style={{ fontFamily: BEBAS, fontSize: 14, letterSpacing: ".2em" }}>FLAG THEORY <span style={{ color: C.blue }}>//</span> SCORE</span>
          </div>
          <span style={{ fontFamily: MONO, fontSize: 8, color: C.dim }}>{step} / {FLAGS.length}</span>
        </div>

        {/* PROGRESS */}
        <div style={{ height: 3, background: C.dim, flexShrink: 0, position: "relative", zIndex: 1 }}>
          <div style={{ height: "100%", width: `${(step / FLAGS.length) * 100}%`, background: C.blue, transition: "width .4s ease" }} />
        </div>

        <div style={{ position: "relative", zIndex: 1, flex: 1, overflowY: "auto", padding: "12px 14px 20px", animation: "up .25s ease" }}>

          {/* FLAG HEADER */}
          <div style={{ background: C.panel2, border: `1px solid ${C.border2}`, padding: "12px 14px", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 28 }}>{flag.icon}</span>
              <div>
                <div style={{ fontFamily: BEBAS, fontSize: 18, letterSpacing: ".12em", color: C.white, lineHeight: 1 }}>{flag.title}</div>
                <div style={{ fontFamily: MONO, fontSize: 8, color: C.muted, marginTop: 2 }}>{flag.subtitle}</div>
              </div>
              <div style={{ marginLeft: "auto", textAlign: "right" }}>
                <div style={{ fontFamily: BEBAS, fontSize: 22, color: C.blue, lineHeight: 1 }}>{flagScore}</div>
                <div style={{ fontFamily: MONO, fontSize: 7, color: C.dim }}>/{flag.maxScore}</div>
              </div>
            </div>
            <div style={{ fontFamily: MONO, fontSize: 8, color: C.dim, lineHeight: 1.6 }}>{flag.description}</div>
          </div>

          {/* QUESTIONS */}
          {flag.questions.map(q => (
            <SelectQ key={q.id} q={q} value={answers[q.id]} onChange={setAnswer} />
          ))}

          {/* NAV BUTTONS */}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {step > 1 && (
              <button onClick={() => setStep(step - 1)}
                style={{ flex: 1, fontFamily: MONO, fontSize: 9, letterSpacing: ".15em", padding: "11px", background: "none", border: `1px solid ${C.border2}`, color: C.blue }}>
                ← ANTERIOR
              </button>
            )}
            <button
              onClick={() => step < FLAGS.length ? setStep(step + 1) : setStep(7)}
              disabled={!flagAnswered(flag)}
              style={{ flex: 2, fontFamily: MONO, fontSize: 9, letterSpacing: ".2em", padding: "11px", background: flagAnswered(flag) ? C.blue : C.dim, border: "none", color: flagAnswered(flag) ? "#fff" : C.muted, transition: "all .2s" }}>
              {step < FLAGS.length ? `SIGUIENTE → BANDERA ${step + 1}` : "▶ VER MI SCORE"}
            </button>
          </div>

          {/* Mini flag progress */}
          <div style={{ display: "flex", gap: 5, marginTop: 14, justifyContent: "center" }}>
            {FLAGS.map((f, i) => (
              <div key={f.id} onClick={() => setStep(i + 1)}
                style={{ fontFamily: MONO, fontSize: 11, cursor: "pointer", opacity: i + 1 === step ? 1 : flagAnswered(f) ? 0.8 : 0.3, filter: i + 1 === step ? "none" : "grayscale(0.5)" }}>
                {f.icon}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
