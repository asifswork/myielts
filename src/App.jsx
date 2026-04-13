import { useState, useEffect, useRef, useCallback } from "react";

/* ── Storage adapter (localStorage replaces Claude artifact storage) ── */
const store = {
  get: (key) => { try { const v = localStorage.getItem(key); return v ? { value: v } : null; } catch { return null; } },
  set: (key, val) => { try { localStorage.setItem(key, val); return true; } catch { return false; } },
};

/* ── Word Bank ── */
const WORDS = {
  "Common Misspellings": [
    { w: "government",    h: "The group that rules a country" },
    { w: "environment",   h: "The natural world around us" },
    { w: "beginning",     h: "The very start of something" },
    { w: "necessary",     h: "Required or essential" },
    { w: "definitely",    h: "Without any doubt; certainly" },
    { w: "separately",    h: "Apart from others; individually" },
    { w: "achievement",   h: "A thing done successfully with effort" },
    { w: "argument",      h: "A reason given in support of a position" },
    { w: "committee",     h: "A group appointed for a specific function" },
    { w: "embarrass",     h: "To cause awkwardness or self-consciousness" },
    { w: "occurrence",    h: "An incident or event that takes place" },
    { w: "recommend",     h: "To suggest something as suitable" },
    { w: "successful",    h: "Having achieved an aim or purpose" },
    { w: "believe",       h: "To accept something as true" },
    { w: "experience",    h: "Practical contact with events or reality" },
  ],
  "Academic Word List": [
    { w: "analysis",        h: "Detailed examination of elements or structure" },
    { w: "hypothesis",      h: "A proposed explanation for investigation" },
    { w: "significant",     h: "Important; worthy of attention" },
    { w: "relevant",        h: "Closely connected to the matter at hand" },
    { w: "approximately",   h: "Close to the actual but not completely accurate" },
    { w: "demonstrate",     h: "To show evidence or proof of something" },
    { w: "consequently",    h: "As a result; therefore" },
    { w: "infrastructure",  h: "Basic physical systems of a country or region" },
    { w: "characteristic",  h: "A feature typical of a person or thing" },
    { w: "responsibility",  h: "The duty to deal with or take care of something" },
    { w: "alternative",     h: "Available as another possibility or choice" },
    { w: "sufficient",      h: "Enough for a particular purpose" },
    { w: "implement",       h: "To put a plan or decision into effect" },
    { w: "evaluate",        h: "To assess the quality or importance of" },
    { w: "preliminary",     h: "Coming before the main action; preparatory" },
  ],
  "IELTS Listening": [
    { w: "appointment",     h: "A scheduled meeting or arrangement" },
    { w: "registration",    h: "The process of officially enrolling" },
    { w: "accommodation",   h: "A place to live or stay temporarily" },
    { w: "qualification",   h: "A certificate proving competence or training" },
    { w: "laboratory",      h: "A room equipped for scientific experiments" },
    { w: "questionnaire",   h: "A set of printed questions for a survey" },
    { w: "guarantee",       h: "A formal promise that something will occur" },
    { w: "colleague",       h: "A person with whom one works" },
    { w: "volunteer",       h: "A person who freely offers to help" },
    { w: "assessment",      h: "The evaluation or judgement of something" },
    { w: "certificate",     h: "An official document proving a fact" },
    { w: "application",     h: "A formal request submitted to an authority" },
    { w: "extension",       h: "An additional period granted for a deadline" },
    { w: "department",      h: "A division of a large organisation or institution" },
    { w: "anniversary",     h: "The yearly recurrence of a notable date" },
  ],
  "Environment & Science": [
    { w: "sustainability",  h: "Avoiding depletion of natural resources" },
    { w: "biodiversity",    h: "Variety of plant and animal life in an area" },
    { w: "deforestation",   h: "Clearing a wide area of trees" },
    { w: "atmosphere",      h: "The layer of gases surrounding the Earth" },
    { w: "conservation",    h: "Protection of the natural environment" },
    { w: "contamination",   h: "Making something impure or toxic" },
    { w: "phenomenon",      h: "A fact or situation observed to exist" },
    { w: "psychological",   h: "Relating to the mind and behaviour" },
    { w: "technological",   h: "Relating to or using technology" },
    { w: "pharmaceutical",  h: "Relating to the preparation of medicinal drugs" },
    { w: "archaeological",  h: "Relating to the study of history via artefacts" },
    { w: "equilibrium",     h: "A state of balance between opposing forces" },
    { w: "coefficient",     h: "A numerical measure expressing a property" },
    { w: "electromagnetic", h: "Relating to the electromagnetic field" },
    { w: "photosynthesis",  h: "Process by which plants make food from sunlight" },
  ],
};

const ALL_WORDS = Object.entries(WORDS).flatMap(([cat, items]) =>
  items.map(i => ({ ...i, cat }))
);

/* ── SM-2 ── */
function sm2(card = {}, q) {
  let { ef = 2.5, interval = 0, reps = 0 } = card;
  if (q >= 3) {
    interval = reps === 0 ? 1 : reps === 1 ? 6 : Math.round(interval * ef);
    reps++;
  } else { reps = 0; interval = 1; }
  ef = Math.max(1.3, ef + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return { ef, interval, reps, due: Date.now() + interval * 86400000, lastQ: q };
}

/* ── Crypto ── */
async function hashPw(pw) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* ── TTS ── */
function speak(text, rate = 0.85) {
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = rate;
  const vv = window.speechSynthesis.getVoices();
  utt.voice = vv.find(v => v.lang === "en-GB") || vv.find(v => v.lang === "en-AU") || vv.find(v => v.lang.startsWith("en")) || null;
  window.speechSynthesis.speak(utt);
}

/* ── Helpers ── */
function charFeedback(target, typed) {
  return target.split("").map((ch, i) => {
    if (i >= typed.length) return "empty";
    return typed[i]?.toLowerCase() === ch.toLowerCase() ? "correct" : "wrong";
  });
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ════════════════════════════════
   GUEST BANNER
════════════════════════════════ */
function GuestBanner({ onSignUp, wordsStudied }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div style={{ background: "linear-gradient(135deg, rgba(45,212,191,0.06), rgba(99,102,241,0.06))", border: "1px solid rgba(45,212,191,0.18)", borderRadius: 14, padding: "14px 16px", marginBottom: 16, position: "relative" }}>
      <button onClick={() => setDismissed(true)} style={{ position: "absolute", top: 10, right: 12, background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 15, lineHeight: 1 }}>x</button>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#2dd4bf", marginBottom: 4 }}>Guest session — progress not saved</div>
      <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.5, marginBottom: wordsStudied > 0 ? 10 : 0 }}>
        {wordsStudied > 0
          ? `You have drilled ${wordsStudied} word${wordsStudied > 1 ? "s" : ""} this session. Create a free account to keep your progress.`
          : "Your results will be lost when you close this page."}
      </div>
      {wordsStudied > 0 && (
        <button onClick={onSignUp} style={{ background: "#2dd4bf", border: "none", borderRadius: 9, padding: "8px 16px", color: "#0f172a", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          Save my progress
        </button>
      )}
    </div>
  );
}

/* ════════════════════════════════
   APP ROOT
════════════════════════════════ */
export default function App() {
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [progress, setProgress] = useState({});
  const [screen, setScreen] = useState("dashboard");
  const [practiceConfig, setPracticeConfig] = useState(null);
  const [showAuthOverlay, setShowAuthOverlay] = useState(false);

  const loadProgress = (u) => {
    const r = store.get(`progress:${u}`);
    if (r) { try { setProgress(JSON.parse(r.value)); } catch { setProgress({}); } }
    else setProgress({});
  };

  const persistProgress = (u, p) => {
    store.set(`progress:${u}`, JSON.stringify(p));
  };

  const updateCard = useCallback((word, q) => {
    setProgress(prev => {
      const next = { ...prev, [word]: sm2(prev[word], q) };
      if (user && !isGuest) persistProgress(user, next);
      return next;
    });
  }, [user, isGuest]);

  const handleLogin = (u) => {
    setUser(u); setIsGuest(false); setShowAuthOverlay(false);
    loadProgress(u); setScreen("dashboard");
  };

  const handleLoginWithMigration = (u, existingProgress) => {
    setUser(u); setIsGuest(false); setShowAuthOverlay(false);
    const r = store.get(`progress:${u}`);
    let loaded = {};
    if (r) { try { loaded = JSON.parse(r.value); } catch {} }
    const merged = { ...existingProgress };
    Object.entries(loaded).forEach(([k, v]) => {
      if (!merged[k] || v.reps > merged[k].reps) merged[k] = v;
    });
    setProgress(merged);
    persistProgress(u, merged);
    setScreen("dashboard");
  };

  const handleGuest = () => { setUser(null); setIsGuest(true); setProgress({}); setScreen("dashboard"); };
  const handleLogout = () => { setUser(null); setIsGuest(false); setProgress({}); setScreen("dashboard"); };

  if (!user && !isGuest) return <AuthScreen onLogin={handleLogin} onGuest={handleGuest} />;
  if (showAuthOverlay) return <AuthScreen onLogin={(u) => handleLoginWithMigration(u, progress)} onGuest={() => setShowAuthOverlay(false)} guestMigration={true} guestProgress={progress} />;

  return (
    <div style={{ minHeight: "100vh", background: "#030712", color: "#f1f5f9", fontFamily: "'Segoe UI', system-ui, sans-serif", display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, overflowY: "auto", paddingBottom: screen === "practice" ? 0 : 72 }}>
        {screen === "dashboard" && <Dashboard user={user} isGuest={isGuest} progress={progress} onStartPractice={cfg => { setPracticeConfig(cfg); setScreen("practice"); }} onSignUp={() => setShowAuthOverlay(true)} />}
        {screen === "practice" && practiceConfig && <PracticeSession config={practiceConfig} progress={progress} isGuest={isGuest} onUpdateCard={updateCard} onExit={() => setScreen("dashboard")} onSignUp={() => { setScreen("dashboard"); setShowAuthOverlay(true); }} />}
        {screen === "progress" && <ProgressScreen progress={progress} isGuest={isGuest} onBack={() => setScreen("dashboard")} onSignUp={() => setShowAuthOverlay(true)} />}
      </div>
      {screen !== "practice" && <BottomNav screen={screen} setScreen={setScreen} isGuest={isGuest} onLogout={handleLogout} />}
    </div>
  );
}

/* ════════════════════════════════
   AUTH
════════════════════════════════ */
function AuthScreen({ onLogin, onGuest, guestMigration = false, guestProgress = {} }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const wordsStudied = Object.keys(guestProgress).length;

  const s = {
    wrap: { minHeight: "100vh", background: "#030712", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 },
    card: { width: "100%", maxWidth: 380, background: "#0f172a", borderRadius: 20, padding: 28, border: "1px solid #1e293b" },
    logoText: { fontSize: 26, fontWeight: 800, color: "#2dd4bf", letterSpacing: -0.5, textAlign: "center" },
    logoSub: { fontSize: 13, color: "#64748b", marginTop: 4, textAlign: "center", marginBottom: 24 },
    migrationNote: { background: "rgba(45,212,191,0.08)", border: "1px solid rgba(45,212,191,0.2)", borderRadius: 12, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "#2dd4bf", lineHeight: 1.5 },
    tabRow: { display: "flex", background: "#1e293b", borderRadius: 12, padding: 4, marginBottom: 20 },
    tab: (a) => ({ flex: 1, padding: "8px 0", borderRadius: 9, fontSize: 13, fontWeight: 600, border: "none", cursor: "pointer", background: a ? "#2dd4bf" : "transparent", color: a ? "#0f172a" : "#94a3b8" }),
    label: { display: "block", fontSize: 11, color: "#64748b", marginBottom: 6, fontWeight: 500, letterSpacing: 0.3 },
    input: { width: "100%", background: "#1e293b", border: "1.5px solid #334155", borderRadius: 12, padding: "12px 16px", color: "#f1f5f9", fontSize: 15, outline: "none", boxSizing: "border-box" },
    err: { color: "#f87171", fontSize: 12, textAlign: "center", marginTop: 4 },
    btn: { width: "100%", background: "#2dd4bf", border: "none", borderRadius: 12, padding: "14px 0", color: "#0f172a", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 8, boxSizing: "border-box", display: "block" },
    divider: { display: "flex", alignItems: "center", gap: 10, margin: "16px 0" },
    divLine: { flex: 1, height: 1, background: "#1e293b" },
    divText: { fontSize: 11, color: "#334155" },
    guestBtn: { width: "100%", background: "transparent", border: "1.5px solid #1e293b", borderRadius: 12, padding: "13px 0", color: "#64748b", fontSize: 14, fontWeight: 600, cursor: "pointer", boxSizing: "border-box", display: "block" },
    footer: { textAlign: "center", fontSize: 11, color: "#334155", marginTop: 16 },
  };

  const submit = async () => {
    const u = username.trim().toLowerCase();
    if (!u || !password.trim()) { setError("Both fields are required."); return; }
    if (password.length < 4) { setError("Password must be at least 4 characters."); return; }
    setLoading(true); setError("");
    const hash = await hashPw(password);
    const key = `user:${u}`;
    if (mode === "register") {
      if (store.get(key)) { setError("Username already taken."); setLoading(false); return; }
      store.set(key, JSON.stringify({ hash }));
      onLogin(u);
    } else {
      const r = store.get(key);
      if (!r) { setError("Username not found."); setLoading(false); return; }
      if (JSON.parse(r.value).hash !== hash) { setError("Incorrect password."); setLoading(false); return; }
      onLogin(u);
    }
    setLoading(false);
  };

  return (
    <div style={s.wrap}>
      <div style={s.card}>
        <div style={s.logoText}>SpellIELTS</div>
        <div style={s.logoSub}>Adaptive spelling practice — smarter every session</div>
        {guestMigration && wordsStudied > 0 && (
          <div style={s.migrationNote}>You studied {wordsStudied} word{wordsStudied > 1 ? "s" : ""} this session. Create an account and we will save all of it automatically.</div>
        )}
        <div style={s.tabRow}>
          {[["login", "Sign In"], ["register", "Register"]].map(([m, label]) => (
            <button key={m} style={s.tab(mode === m)} onClick={() => { setMode(m); setError(""); }}>{label}</button>
          ))}
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={s.label}>USERNAME</label>
          <input style={s.input} value={username} onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} placeholder="e.g. asif" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        </div>
        <div style={{ marginBottom: 6 }}>
          <label style={s.label}>PASSWORD</label>
          <input style={s.input} type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} placeholder="min 4 characters" />
        </div>
        {error && <div style={s.err}>{error}</div>}
        <button style={{ ...s.btn, opacity: loading ? 0.6 : 1 }} onClick={submit} disabled={loading}>
          {loading ? "Please wait..." : mode === "login" ? "Sign In" : guestMigration ? "Create Account & Save Progress" : "Create Account"}
        </button>
        {!guestMigration && (
          <>
            <div style={s.divider}><div style={s.divLine} /><span style={s.divText}>or</span><div style={s.divLine} /></div>
            <button style={s.guestBtn} onClick={onGuest}>Continue as Guest — no account needed</button>
            <div style={{ fontSize: 11, color: "#334155", textAlign: "center", marginTop: 8 }}>Guest progress is lost when you close the page</div>
          </>
        )}
        {guestMigration && <button style={{ ...s.guestBtn, marginTop: 10 }} onClick={onGuest}>Keep practising as guest</button>}
        <div style={s.footer}>Passwords are SHA-256 hashed. Stored in browser localStorage.</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════
   DASHBOARD
════════════════════════════════ */
function Dashboard({ user, isGuest, progress, onStartPractice, onSignUp }) {
  const dueWords = ALL_WORDS.filter(w => { const c = progress[w.w]; return !c || c.due <= Date.now(); });
  const studied = Object.keys(progress).length;
  const cards = Object.values(progress);
  const accuracy = cards.length ? Math.round(cards.filter(c => c.lastQ >= 3).length / cards.length * 100) : 0;
  const streak = cards.filter(c => c.reps >= 2).length;

  const s = {
    page: { padding: "20px 16px", maxWidth: 480, margin: "0 auto" },
    header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, paddingTop: 8 },
    hello: { fontSize: 20, fontWeight: 700 },
    sub: { fontSize: 12, color: "#64748b", marginTop: 2 },
    dueNum: { fontSize: 32, fontWeight: 800, color: "#2dd4bf", lineHeight: 1 },
    dueLabel: { fontSize: 11, color: "#64748b", marginTop: 2, textAlign: "right" },
    statsRow: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 },
    statBox: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "12px 8px", textAlign: "center" },
    statVal: (c) => ({ fontSize: 22, fontWeight: 800, color: c }),
    statLbl: { fontSize: 11, color: "#475569", marginTop: 2 },
    cta: { width: "100%", background: "linear-gradient(135deg, #2dd4bf, #0891b2)", border: "none", borderRadius: 16, padding: "18px 0", color: "#0f172a", fontSize: 16, fontWeight: 800, cursor: "pointer", marginBottom: 20, display: "block", boxSizing: "border-box" },
    sectionLabel: { fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 10 },
    catBtn: { width: "100%", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "14px 16px", textAlign: "left", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, color: "#f1f5f9", boxSizing: "border-box" },
    catName: { fontSize: 14, fontWeight: 600 },
    catSub: { fontSize: 11, color: "#475569", marginTop: 2 },
    badge: { background: "rgba(45,212,191,0.15)", color: "#2dd4bf", fontSize: 11, padding: "3px 10px", borderRadius: 99, fontWeight: 600 },
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <div style={s.hello}>{isGuest ? "Guest session" : `Hey, ${user}`}</div>
          <div style={s.sub}>Ready to drill?</div>
        </div>
        <div>
          <div style={s.dueNum}>{dueWords.length}</div>
          <div style={s.dueLabel}>words due</div>
        </div>
      </div>
      {isGuest && <GuestBanner onSignUp={onSignUp} wordsStudied={studied} />}
      <div style={s.statsRow}>
        {[["Studied", studied, "#f1f5f9"], ["Accuracy", `${accuracy}%`, "#2dd4bf"], ["Strong", streak, "#818cf8"]].map(([label, val, color]) => (
          <div key={label} style={s.statBox}>
            <div style={s.statVal(color)}>{val}</div>
            <div style={s.statLbl}>{label}</div>
          </div>
        ))}
      </div>
      {dueWords.length > 0 && (
        <button style={s.cta} onClick={() => onStartPractice({ mode: "review", words: shuffle(dueWords).slice(0, 20) })}>
          Start Review — {Math.min(dueWords.length, 20)} words due
        </button>
      )}
      <div style={s.sectionLabel}>Practice by Category</div>
      {Object.entries(WORDS).map(([cat, items]) => {
        const catDue = items.filter(w => { const c = progress[w.w]; return !c || c.due <= Date.now(); }).length;
        return (
          <button key={cat} style={s.catBtn} onClick={() => onStartPractice({ mode: "category", words: shuffle(items.map(i => ({ ...i, cat }))) })}>
            <div>
              <div style={s.catName}>{cat}</div>
              <div style={s.catSub}>{items.length} words</div>
            </div>
            {catDue > 0 && <span style={s.badge}>{catDue} due</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ════════════════════════════════
   PRACTICE SESSION
════════════════════════════════ */
function PracticeSession({ config, progress, isGuest, onUpdateCard, onExit, onSignUp }) {
  const [queue] = useState(() => shuffle(config.words));
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState("input");
  const [stats, setStats] = useState({ correct: 0, total: 0 });
  const [rate, setRate] = useState(0.85);
  const [hintShown, setHintShown] = useState(false);
  const inputRef = useRef(null);

  const current = queue[idx];
  const target = current?.w || "";
  const isCorrect = typed.trim().toLowerCase() === target.toLowerCase();
  const isComplete = typed.trim().length > 0;

  useEffect(() => {
    if (phase === "input" && current) {
      setTimeout(() => { inputRef.current?.focus(); speak(current.w, rate); }, 80);
    }
  }, [idx, phase]);

  const handleCheck = () => {
    if (!isComplete) return;
    setPhase("result");
    setStats(s => ({ correct: s.correct + (isCorrect ? 1 : 0), total: s.total + 1 }));
  };

  const handleNext = () => {
    onUpdateCard(target, isCorrect ? 4 : 0);
    if (idx + 1 >= queue.length) { setPhase("done"); return; }
    setIdx(i => i + 1);
    setTyped(""); setPhase("input"); setHintShown(false);
  };

  const pct = stats.total ? Math.round(stats.correct / stats.total * 100) : 0;

  const s = {
    page: { minHeight: "100vh", background: "#030712", padding: "16px", display: "flex", flexDirection: "column", maxWidth: 480, margin: "0 auto", boxSizing: "border-box" },
    topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, paddingTop: 4 },
    exitBtn: { background: "none", border: "none", color: "#64748b", fontSize: 13, cursor: "pointer" },
    counter: { fontSize: 13, color: "#64748b" },
    catPill: { background: "#1e293b", color: "#94a3b8", fontSize: 11, padding: "3px 10px", borderRadius: 99 },
    progressBar: { height: 3, background: "#1e293b", borderRadius: 99, marginBottom: 28 },
    progressFill: { height: 3, background: "#2dd4bf", borderRadius: 99, transition: "width 0.4s ease" },
    audioBtn: { width: 80, height: 80, background: "rgba(45,212,191,0.08)", border: "2px solid rgba(45,212,191,0.25)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", margin: "0 auto 20px" },
    rateRow: { display: "flex", justifyContent: "center", gap: 8, marginBottom: 28 },
    rateBtn: { background: "#1e293b", color: "#64748b", border: "none", borderRadius: 99, padding: "5px 18px", fontSize: 12, fontWeight: 600, cursor: "pointer" },
    input: { width: "100%", background: "#0f172a", border: "2px solid #1e293b", borderRadius: 14, padding: "14px 16px", color: "#f1f5f9", fontSize: 18, textAlign: "center", outline: "none", boxSizing: "border-box", letterSpacing: 1, fontFamily: "monospace" },
    btnRow: { display: "flex", gap: 10, marginTop: 12 },
    hintBtn: { flex: 1, background: "#1e293b", border: "none", color: "#94a3b8", borderRadius: 12, padding: "12px 0", fontSize: 13, cursor: "pointer" },
    checkBtn: (en) => ({ flex: 1, background: en ? "#2dd4bf" : "#1e293b", border: "none", color: en ? "#0f172a" : "#334155", borderRadius: 12, padding: "12px 0", fontSize: 13, fontWeight: 700, cursor: en ? "pointer" : "not-allowed" }),
    hint: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: "12px 16px", fontSize: 13, color: "#94a3b8", textAlign: "center", marginTop: 10, fontStyle: "italic" },
    resultHint: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: "12px 16px", fontSize: 13, color: "#94a3b8", textAlign: "center", fontStyle: "italic", marginBottom: 14 },
    doneWrap: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" },
    donePct: { fontSize: 56, fontWeight: 900, color: "#2dd4bf", lineHeight: 1, marginBottom: 4 },
    doneLabel: { fontSize: 14, color: "#64748b", marginBottom: 8 },
    doneScore: { fontSize: 22, fontWeight: 700, marginBottom: 28 },
    doneBackBtn: { background: "#1e293b", border: "none", borderRadius: 14, padding: "14px 36px", color: "#94a3b8", fontSize: 14, fontWeight: 600, cursor: "pointer" },
    guestCta: { background: "rgba(45,212,191,0.06)", border: "1px solid rgba(45,212,191,0.2)", borderRadius: 16, padding: "18px 20px", marginBottom: 24, width: "100%", boxSizing: "border-box" },
    guestCtaTitle: { fontSize: 14, fontWeight: 700, color: "#2dd4bf", marginBottom: 4 },
    guestCtaBody: { fontSize: 12, color: "#94a3b8", marginBottom: 12, lineHeight: 1.5 },
    guestCtaBtn: { background: "#2dd4bf", border: "none", borderRadius: 10, padding: "10px 20px", color: "#0f172a", fontSize: 13, fontWeight: 700, cursor: "pointer" },
  };

  if (phase === "done") {
    return (
      <div style={s.page}>
        <div style={s.doneWrap}>
          <div style={s.donePct}>{pct}%</div>
          <div style={s.doneLabel}>Session accuracy</div>
          <div style={s.doneScore}>{stats.correct} / {stats.total} correct</div>
          {isGuest && (
            <div style={s.guestCta}>
              <div style={s.guestCtaTitle}>Don't lose this progress</div>
              <div style={s.guestCtaBody}>You studied {stats.total} word{stats.total > 1 ? "s" : ""}. Without an account your results disappear when you leave.</div>
              <button style={s.guestCtaBtn} onClick={onSignUp}>Save progress — create account</button>
            </div>
          )}
          <button style={s.doneBackBtn} onClick={onExit}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div style={s.page}>
      <div style={s.topBar}>
        <button style={s.exitBtn} onClick={onExit}>Exit</button>
        <span style={s.counter}>{idx + 1} / {queue.length}</span>
        <span style={s.catPill}>{current.cat}</span>
      </div>
      <div style={s.progressBar}>
        <div style={{ ...s.progressFill, width: `${(idx / queue.length) * 100}%` }} />
      </div>
      <button style={s.audioBtn} onClick={() => speak(target, rate)}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="#2dd4bf">
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
        </svg>
      </button>
      <div style={s.rateRow}>
        <button style={s.rateBtn} onClick={() => { const r = Math.max(0.4, rate - 0.2); setRate(r); speak(target, r); }}>Slower</button>
        <button style={s.rateBtn} onClick={() => { const r = Math.min(1.4, rate + 0.2); setRate(r); speak(target, r); }}>Faster</button>
      </div>

      {phase === "input" && (
        <div>
          <input ref={inputRef} value={typed}
            onChange={e => setTyped(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleCheck()}
            style={s.input} placeholder="type the word..."
            autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          <div style={s.btnRow}>
            <button style={s.hintBtn} onClick={() => setHintShown(h => !h)}>{hintShown ? "Hide hint" : "Show hint"}</button>
            <button style={s.checkBtn(isComplete)} onClick={handleCheck} disabled={!isComplete}>Check</button>
          </div>
          {hintShown && <div style={s.hint}>{current.h}</div>}
        </div>
      )}

      {phase === "result" && (
        <div>
          <div style={{
            borderRadius: 14, padding: "20px 16px", marginBottom: 14,
            background: isCorrect ? "rgba(45,212,191,0.08)" : "rgba(248,113,113,0.08)",
            border: `1.5px solid ${isCorrect ? "rgba(45,212,191,0.3)" : "rgba(248,113,113,0.3)"}`,
          }}>
            {isCorrect ? (
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#2dd4bf", marginBottom: 8, letterSpacing: 0.5 }}>CORRECT</div>
                <div style={{ fontFamily: "monospace", fontSize: 28, fontWeight: 800, color: "#2dd4bf", letterSpacing: 3 }}>{target}</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", marginBottom: 6, letterSpacing: 0.5 }}>YOU TYPED</div>
                  <div style={{ fontFamily: "monospace", fontSize: 28, fontWeight: 800, color: "#f87171", letterSpacing: 3 }}>{typed}</div>
                </div>
                <div style={{ height: 1, background: "#1e293b" }} />
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", marginBottom: 6, letterSpacing: 0.5 }}>CORRECT</div>
                  <div style={{ fontFamily: "monospace", fontSize: 28, fontWeight: 800, color: "#2dd4bf", letterSpacing: 3 }}>{target}</div>
                </div>
              </div>
            )}
          </div>
          <div style={s.resultHint}>{current.h}</div>
          <button onClick={handleNext} style={{ width: "100%", background: isCorrect ? "#2dd4bf" : "#1e293b", border: "none", borderRadius: 14, padding: "15px 0", color: isCorrect ? "#0f172a" : "#94a3b8", fontSize: 15, fontWeight: 700, cursor: "pointer", boxSizing: "border-box" }}>
            {idx + 1 >= queue.length ? "Finish" : "Next word"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════
   PROGRESS SCREEN
════════════════════════════════ */
function ProgressScreen({ progress, isGuest, onBack, onSignUp }) {
  const studied = ALL_WORDS.filter(w => progress[w.w]);
  const mastered = studied.filter(w => progress[w.w]?.reps >= 3);
  const struggling = studied.filter(w => progress[w.w]?.lastQ < 3);
  const cards = Object.values(progress);
  const accuracy = cards.length ? Math.round(cards.filter(c => c.lastQ >= 3).length / cards.length * 100) : 0;
  const catStats = Object.entries(WORDS).map(([cat, items]) => {
    const done = items.filter(w => progress[w.w]);
    const good = done.filter(w => progress[w.w]?.lastQ >= 3);
    return { cat, total: items.length, done: done.length, good: good.length };
  });

  const s = {
    page: { padding: "20px 16px", maxWidth: 480, margin: "0 auto" },
    topBar: { display: "flex", alignItems: "center", gap: 12, marginBottom: 20, paddingTop: 4 },
    backBtn: { background: "none", border: "none", color: "#64748b", fontSize: 13, cursor: "pointer" },
    title: { fontSize: 18, fontWeight: 700 },
    statsRow: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 },
    statBox: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "12px 8px", textAlign: "center" },
    statVal: (c) => ({ fontSize: 22, fontWeight: 800, color: c }),
    statLbl: { fontSize: 11, color: "#475569", marginTop: 2 },
    sectionLabel: { fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 10 },
    catRow: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: "12px 14px", marginBottom: 8 },
    catName: { fontSize: 13, fontWeight: 600, marginBottom: 6 },
    barTrack: { height: 4, background: "#1e293b", borderRadius: 99 },
    barFill: (pct, color) => ({ height: 4, width: `${pct}%`, background: color, borderRadius: 99 }),
    barMeta: { display: "flex", justifyContent: "space-between", marginTop: 4 },
    barMetaTxt: { fontSize: 10, color: "#475569" },
    wordRow: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
    wordText: (c) => ({ fontFamily: "monospace", fontSize: 13, fontWeight: 600, color: c }),
    wordMeta: { fontSize: 11, color: "#334155" },
    guestCta: { background: "rgba(45,212,191,0.06)", border: "1px solid rgba(45,212,191,0.2)", borderRadius: 14, padding: "16px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 },
    guestCtaTxt: { fontSize: 12, color: "#94a3b8", lineHeight: 1.5, flex: 1 },
    guestCtaBtn: { background: "#2dd4bf", border: "none", borderRadius: 9, padding: "9px 14px", color: "#0f172a", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" },
  };

  return (
    <div style={s.page}>
      <div style={s.topBar}>
        <button style={s.backBtn} onClick={onBack}>Back</button>
        <div style={s.title}>Progress</div>
      </div>
      {isGuest && studied.length > 0 && (
        <div style={s.guestCta}>
          <div style={s.guestCtaTxt}>Create an account to keep this progress permanently.</div>
          <button style={s.guestCtaBtn} onClick={onSignUp}>Save it</button>
        </div>
      )}
      <div style={s.statsRow}>
        {[["Studied", studied.length, "#f1f5f9"], ["Mastered", mastered.length, "#2dd4bf"], ["Accuracy", `${accuracy}%`, "#818cf8"]].map(([label, val, color]) => (
          <div key={label} style={s.statBox}>
            <div style={s.statVal(color)}>{val}</div>
            <div style={s.statLbl}>{label}</div>
          </div>
        ))}
      </div>
      <div style={s.sectionLabel}>By Category</div>
      {catStats.map(({ cat, total, done, good }) => (
        <div key={cat} style={s.catRow}>
          <div style={s.catName}>{cat}</div>
          <div style={s.barTrack}><div style={s.barFill(done / total * 100, "#334155")} /></div>
          <div style={{ ...s.barTrack, marginTop: 3 }}><div style={s.barFill(good / total * 100, "#2dd4bf")} /></div>
          <div style={s.barMeta}>
            <span style={s.barMetaTxt}>{done}/{total} attempted</span>
            <span style={{ ...s.barMetaTxt, color: "#2dd4bf" }}>{good} strong</span>
          </div>
        </div>
      ))}
      {struggling.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={s.sectionLabel}>Needs Work</div>
          {struggling.slice(0, 8).map(w => (
            <div key={w.w} style={s.wordRow}>
              <span style={s.wordText("#f87171")}>{w.w}</span>
              <span style={s.wordMeta}>{w.cat}</span>
            </div>
          ))}
        </div>
      )}
      {mastered.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={s.sectionLabel}>Mastered</div>
          {mastered.slice(0, 8).map(w => (
            <div key={w.w} style={s.wordRow}>
              <span style={s.wordText("#2dd4bf")}>{w.w}</span>
              <span style={s.wordMeta}>{w.cat}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════
   BOTTOM NAV
════════════════════════════════ */
function BottomNav({ screen, setScreen, isGuest, onLogout }) {
  const nav = [
    { id: "dashboard", label: "Home", path: "M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h3a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h3a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" },
    { id: "progress", label: "Progress", path: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" },
  ];
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#0f172a", borderTop: "1px solid #1e293b", display: "flex", zIndex: 100 }}>
      {nav.map(item => (
        <button key={item.id}
          style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 0 8px", gap: 3, background: "none", border: "none", color: screen === item.id ? "#2dd4bf" : "#475569", cursor: "pointer", fontSize: 11, fontWeight: screen === item.id ? 600 : 400 }}
          onClick={() => setScreen(item.id)}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d={item.path} /></svg>
          {item.label}
        </button>
      ))}
      <button onClick={onLogout} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 0 8px", gap: 3, background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 11 }}>
        <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d={isGuest ? "M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" : "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"} />
        </svg>
        {isGuest ? "Sign up" : "Sign out"}
      </button>
    </div>
  );
}
