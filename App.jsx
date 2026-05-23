import { useState, useEffect, useRef } from "react";

// ─── SEAL SVG ───────────────────────────────────────────────
const SealSVG = ({ size = 60, dim = false }) => (
  <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg"
    style={{ width: size, height: size, opacity: dim ? 0.28 : 1, filter: dim ? "grayscale(1)" : "none", flexShrink: 0 }}>
    <circle cx="30" cy="30" r="28" stroke="#c8a96e" strokeWidth="1.5" fill="#1a1208"/>
    <circle cx="30" cy="30" r="22" stroke="#c8a96e" strokeWidth="0.5" fill="none"/>
    <text x="30" y="26" textAnchor="middle" fill="#c8a96e" fontSize="7" fontFamily="Georgia" letterSpacing="2">FUTURE</text>
    <text x="30" y="36" textAnchor="middle" fill="#c8a96e" fontSize="7" fontFamily="Georgia" letterSpacing="2">JOURNAL</text>
    <circle cx="30" cy="30" r="3" fill="#c8a96e" opacity="0.4"/>
  </svg>
);

// ─── HELPERS ────────────────────────────────────────────────
const fmt = (iso) => new Date(iso).toLocaleDateString("en-US", { year:"numeric", month:"long", day:"numeric" });
const fmtShort = (iso) => new Date(iso).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });
const daysUntil = (iso) => Math.ceil((new Date(iso) - new Date()) / 86400000);
const isUnlocked = (iso) => new Date(iso) <= new Date();
const minDate = () => { const d = new Date(); d.setDate(d.getDate()+1); return d.toISOString().split("T")[0]; };

// ─── PROMPT SUGGESTIONS ─────────────────────────────────────
const today = new Date();
const yr = today.getFullYear();
const nextYr = yr + 1;

const PROMPTS = [
  // Birthdays & milestones
  { category: "Milestone", icon: "✦", label: "Your next birthday", hint: "A letter to open when another year turns", dateOffset: null, suggestTitle: "On the Eve of Another Year", suggestDate: `${nextYr}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}` },
  { category: "Milestone", icon: "✦", label: "Five years from today", hint: "Who will you be?", dateOffset: 365*5, suggestTitle: "Five Years From Now", suggestDate: null },
  { category: "Milestone", icon: "✦", label: "One year from today", hint: "Seal your intentions for the year ahead", dateOffset: 365, suggestTitle: "One Year Hence", suggestDate: null },
  { category: "Milestone", icon: "✦", label: "Six months from today", hint: "A mid-year check-in with yourself", dateOffset: 182, suggestTitle: "Halfway Through", suggestDate: null },
  // Seasons & nature
  { category: "Season", icon: "◈", label: "Winter Solstice 2025", hint: "The longest night — what dark are you walking through?", dateOffset: null, suggestTitle: "Letter for the Longest Night", suggestDate: `${yr}-12-21` },
  { category: "Season", icon: "◈", label: "Spring Equinox 2026", hint: "What do you hope will bloom?", dateOffset: null, suggestTitle: "What I Hope Will Bloom", suggestDate: `${nextYr}-03-20` },
  { category: "Season", icon: "◈", label: "Summer Solstice 2026", hint: "The peak of light — what do you want to be burning bright?", dateOffset: null, suggestTitle: "At the Peak of Light", suggestDate: `${nextYr}-06-21` },
  { category: "Season", icon: "◈", label: "Autumn Equinox 2026", hint: "Balance, harvest, release", dateOffset: null, suggestTitle: "The Year's Great Exhale", suggestDate: `${nextYr}-09-22` },
  // Celestial
  { category: "Celestial", icon: "☽", label: "New Year's Day 2026", hint: "Open this at the very start of the new year", dateOffset: null, suggestTitle: "What I Carried Into the New Year", suggestDate: `${nextYr}-01-01` },
  { category: "Celestial", icon: "☽", label: "New Moon (next month)", hint: "Begin again with the dark of the moon", dateOffset: 29, suggestTitle: "A New Moon Intention", suggestDate: null },
  { category: "Celestial", icon: "☽", label: "Total Solar Eclipse 2026", hint: "August 12, 2026 — a rare sky event", dateOffset: null, suggestTitle: "Before the Eclipse", suggestDate: "2026-08-12" },
  { category: "Celestial", icon: "☽", label: "Perseid Meteor Shower 2026", hint: "Peak night Aug 11–13, 2026", dateOffset: null, suggestTitle: "Watching the Stars Fall", suggestDate: "2026-08-11" },
  // Holidays & gatherings
  { category: "Holiday", icon: "❧", label: "Thanksgiving 2025", hint: "What are you grateful for right now?", dateOffset: null, suggestTitle: "What I'm Grateful For", suggestDate: `${yr}-11-27` },
  { category: "Holiday", icon: "❧", label: "New Year's Eve 2025", hint: "Seal a letter for the final night of the year", dateOffset: null, suggestTitle: "Last Night of the Year", suggestDate: `${yr}-12-31` },
  { category: "Holiday", icon: "❧", label: "Valentine's Day 2026", hint: "Write to your future heart", dateOffset: null, suggestTitle: "A Letter About Love", suggestDate: `${nextYr}-02-14` },
  { category: "Holiday", icon: "❧", label: "Your next holiday season", hint: "A cozy December letter", dateOffset: null, suggestTitle: "The Holiday You're Heading Toward", suggestDate: `${nextYr}-12-20` },
  // Just for you
  { category: "Just Because", icon: "∿", label: "A random Tuesday", hint: "Nothing special — just life", dateOffset: 37, suggestTitle: "An Ordinary Future Day", suggestDate: null },
  { category: "Just Because", icon: "∿", label: "The end of a season you're in", hint: "Something beginning or ending right now", dateOffset: 90, suggestTitle: "When This Season Is Over", suggestDate: null },
  { category: "Just Because", icon: "∿", label: "Surprise me", hint: "A mystery date — you won't know when this opens", dateOffset: null, isSurprise: true, suggestTitle: "A Letter I Wasn't Expecting", suggestDate: null },
];

function computeSuggestDate(p) {
  if (p.isSurprise) return null;
  if (p.suggestDate) return p.suggestDate;
  if (p.dateOffset) {
    const d = new Date();
    d.setDate(d.getDate() + p.dateOffset);
    return d.toISOString().split("T")[0];
  }
  return "";
}

// ─── PDF EXPORT ─────────────────────────────────────────────
function exportToPDF(letter) {
  const w = window.open("", "_blank");
  const writtenDate = fmt(letter.writtenOn);
  const deliverDate = letter.surprise ? "A Surprise" : fmt(letter.deliverOn);
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${letter.title}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=Crimson+Text:ital,wght@0,400;1,400&display=swap');
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:#faf7f0; font-family:'Crimson Text',Georgia,serif; color:#2a2010; padding:60px; max-width:680px; margin:0 auto; }
  .masthead { text-align:center; margin-bottom:40px; border-bottom:1px solid #c8a96e44; padding-bottom:32px; }
  .brand { font-family:'Cinzel',serif; font-size:11px; letter-spacing:0.35em; color:#c8a96e; text-transform:uppercase; margin-bottom:12px; }
  .title { font-family:'Cinzel',serif; font-size:24px; color:#1a1208; letter-spacing:0.06em; margin-bottom:10px; font-weight:400; }
  .meta { font-size:12px; color:#7a6a4a; letter-spacing:0.08em; line-height:1.8; }
  .divider { width:120px; height:1px; background:#c8a96e44; margin:28px auto; }
  .body-text { font-size:17px; line-height:1.9; white-space:pre-wrap; color:#2a1808; }
  .closing { margin-top:48px; text-align:right; font-style:italic; color:#7a6a4a; font-size:14px; }
  .footer { margin-top:60px; padding-top:20px; border-top:1px solid #c8a96e22; text-align:center; font-size:10px; color:#b0a070; letter-spacing:0.2em; font-family:'Cinzel',serif; text-transform:uppercase; }
  @media print { body { padding:40px; } }
</style>
</head>
<body>
<div class="masthead">
  <div class="brand">Future Journal</div>
  <div class="title">${letter.title}</div>
  <div class="meta">Written on ${writtenDate}<br>Opened on ${deliverDate}</div>
</div>
<div class="divider"></div>
<div class="body-text">${letter.body.replace(/</g,"&lt;").replace(/>/g,"&gt;")}</div>
<div class="closing">— Your past self</div>
<div class="footer">Future Journal &nbsp;·&nbsp; A letter to the self you are becoming</div>
<script>window.onload = () => { window.print(); }<\/script>
</body>
</html>`;
  w.document.write(html);
  w.document.close();
}

// ─── MAIN APP ───────────────────────────────────────────────
export default function FutureJournal() {
  const [letters, setLetters] = useState([]);
  const [view, setView] = useState("vault");
  const [activeLetter, setActiveLetter] = useState(null);
  const [form, setForm] = useState({ title:"", body:"", deliverOn:"", surprise:false });
  const [saved, setSaved] = useState(false);
  const [promptFilter, setPromptFilter] = useState("All");
  const textRef = useRef(null);

  useEffect(() => {
    try { const s = localStorage.getItem("fj2_letters"); if (s) setLetters(JSON.parse(s)); } catch {}
  }, []);

  const persist = (u) => { setLetters(u); try { localStorage.setItem("fj2_letters", JSON.stringify(u)); } catch {} };

  const handleSend = () => {
    if (!form.title.trim() || !form.body.trim()) return;
    if (!form.surprise && !form.deliverOn) return;
    let deliverOn;
    if (form.surprise) {
      // random date: 1 month to 3 years from now
      const days = 30 + Math.floor(Math.random() * (365 * 3 - 30));
      const d = new Date(); d.setDate(d.getDate() + days);
      deliverOn = d.toISOString();
    } else {
      deliverOn = new Date(form.deliverOn + "T00:00:00").toISOString();
    }
    const letter = { id: Date.now(), title: form.title.trim(), body: form.body.trim(), writtenOn: new Date().toISOString(), deliverOn, surprise: form.surprise };
    persist([letter, ...letters]);
    setForm({ title:"", body:"", deliverOn:"", surprise:false });
    setSaved(true);
    setTimeout(() => { setSaved(false); setView("vault"); }, 2000);
  };

  const usePrompt = (p) => {
    const date = computeSuggestDate(p);
    const isSurprise = !!p.isSurprise;
    setForm({ title: p.suggestTitle, body: "", deliverOn: date || "", surprise: isSurprise });
    setView("compose");
    setSaved(false);
    setTimeout(() => textRef.current?.focus(), 100);
  };

  const handleOpen = (l) => { if (!isUnlocked(l.deliverOn)) return; setActiveLetter(l); setView("read"); };
  const handleDelete = (id) => { persist(letters.filter(l=>l.id!==id)); if(activeLetter?.id===id){setActiveLetter(null);setView("vault");} };

  const locked = letters.filter(l=>!isUnlocked(l.deliverOn)).sort((a,b)=>new Date(a.deliverOn)-new Date(b.deliverOn));
  const unlocked = letters.filter(l=>isUnlocked(l.deliverOn)).sort((a,b)=>new Date(b.deliverOn)-new Date(a.deliverOn));

  const cats = ["All", ...Array.from(new Set(PROMPTS.map(p=>p.category)))];
  const filteredPrompts = promptFilter === "All" ? PROMPTS : PROMPTS.filter(p=>p.category===promptFilter);

  return (
    <div style={{ minHeight:"100vh", background:"#0e0c08", color:"#e8dfc8", fontFamily:"'IM Fell English',Georgia,serif", position:"relative" }}>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Cinzel:wght@400;600&family=Crimson+Text:ital,wght@0,400;0,600;1,400&display=swap');
      *{box-sizing:border-box;margin:0;padding:0}
      ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0e0c08}::-webkit-scrollbar-thumb{background:#3a2e1a;border-radius:2px}
      .grain{position:fixed;inset:0;pointer-events:none;z-index:100;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");opacity:.3}
      .vig{position:fixed;inset:0;pointer-events:none;z-index:99;background:radial-gradient(ellipse at center,transparent 50%,rgba(0,0,0,.65) 100%)}
      .hdr{text-align:center;padding:44px 20px 16px;position:relative;z-index:10}
      .hdr h1{font-family:'Cinzel',serif;font-size:clamp(26px,5vw,46px);letter-spacing:.18em;color:#c8a96e;font-weight:400;text-shadow:0 0 40px rgba(200,169,110,.3)}
      .hdr .sub{font-family:'IM Fell English',serif;font-style:italic;font-size:13px;color:#7a6a4a;letter-spacing:.1em;margin-top:5px}
      .div{width:180px;height:1px;background:linear-gradient(to right,transparent,#c8a96e44,transparent);margin:14px auto}
      .nav{display:flex;justify-content:center;gap:28px;padding:0 20px 28px;position:relative;z-index:10;flex-wrap:wrap}
      .nb{background:none;border:none;cursor:pointer;font-family:'Cinzel',serif;font-size:10px;letter-spacing:.22em;color:#7a6a4a;padding:5px 0;position:relative;transition:color .3s;text-transform:uppercase}
      .nb:hover,.nb.act{color:#c8a96e}
      .nb.act::after{content:'';position:absolute;bottom:0;left:0;right:0;height:1px;background:#c8a96e}
      .main{max-width:800px;margin:0 auto;padding:0 20px 80px;position:relative;z-index:10}
      .slbl{font-family:'Cinzel',serif;font-size:9px;letter-spacing:.35em;color:#5a4a2a;text-transform:uppercase;margin-bottom:14px;display:flex;align-items:center;gap:10px}
      .slbl::before,.slbl::after{content:'';flex:1;height:1px;background:#2a2010}
      .lcard{background:#13100a;border:1px solid #2a2010;border-radius:2px;padding:18px 22px;margin-bottom:10px;cursor:pointer;transition:border-color .3s,background .3s;display:flex;align-items:flex-start;gap:14px;position:relative;overflow:hidden}
      .lcard:hover{border-color:#3a2e1a;background:#161209}
      .lcard.ul:hover{border-color:#c8a96e55}
      .lcard.lk{cursor:default}
      .cbody{flex:1;min-width:0}
      .ctit{font-family:'Cinzel',serif;font-size:13px;color:#c8a96e;letter-spacing:.05em;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lcard.lk .ctit{color:#7a6a4a}
      .cdts{font-size:11px;color:#5a4a2a;letter-spacing:.04em}
      .cdts span{color:#7a6a4a}
      .ccd{font-family:'Cinzel',serif;font-size:10px;letter-spacing:.1em;margin-top:5px;color:#5a4a2a}
      .cst{font-family:'Cinzel',serif;font-size:9px;letter-spacing:.18em;padding:3px 7px;border:1px solid currentColor;border-radius:1px;flex-shrink:0;align-self:center;text-transform:uppercase}
      .stlk{color:#4a3a1a}.stul{color:#c8a96e}.stsu{color:#7a6aaa}
      .evlt{text-align:center;padding:56px 20px;color:#3a2e1a;font-style:italic;font-size:15px;line-height:1.7}
      /* compose */
      .cw{max-width:600px;margin:0 auto}
      .clbl{font-family:'Cinzel',serif;font-size:9px;letter-spacing:.3em;color:#5a4a2a;text-transform:uppercase;display:block;margin-bottom:7px}
      .ci,.cta,.cdate{width:100%;background:#13100a;border:1px solid #2a2010;color:#e8dfc8;font-family:'IM Fell English',Georgia,serif;font-size:15px;padding:11px 13px;border-radius:2px;outline:none;transition:border-color .3s;-webkit-appearance:none}
      .ci:focus,.cta:focus,.cdate:focus{border-color:#c8a96e44}
      .ci::placeholder,.cta::placeholder{color:#3a2e1a}
      .cta{min-height:260px;resize:vertical;line-height:1.75;font-style:italic}
      .cdate{color-scheme:dark;cursor:pointer}
      .cdate::-webkit-calendar-picker-indicator{filter:invert(.5) sepia(1) saturate(.5)}
      .cf{margin-bottom:22px}
      .cfooter{display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:12px;flex-wrap:wrap}
      .sbtn{background:none;border:1px solid #c8a96e;color:#c8a96e;font-family:'Cinzel',serif;font-size:10px;letter-spacing:.25em;padding:11px 28px;cursor:pointer;transition:all .3s;text-transform:uppercase;white-space:nowrap}
      .sbtn:hover{background:#c8a96e11}
      .sbtn:disabled{opacity:.28;cursor:default}
      .snote{font-size:11px;color:#3a2e1a;font-style:italic;flex:1}
      .svmsg{text-align:center;padding:40px;font-family:'Cinzel',serif;font-size:12px;letter-spacing:.2em;color:#c8a96e;animation:fi .4s ease}
      /* surprise toggle */
      .sptog{display:flex;align-items:center;gap:10px;margin-bottom:22px;cursor:pointer;user-select:none}
      .sptog input{accent-color:#c8a96e;width:15px;height:15px;cursor:pointer}
      .sptog .sptxt{font-family:'Cinzel',serif;font-size:9px;letter-spacing:.2em;color:#7a6a4a;text-transform:uppercase}
      .sptog:hover .sptxt{color:#c8a96e}
      .surprisepill{display:inline-block;background:#1a1520;border:1px solid #7a6aaa44;border-radius:1px;padding:7px 14px;font-size:11px;color:#9a8aaa;font-style:italic;margin-top:6px}
      /* prompts */
      .pcats{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px}
      .pcat{background:none;border:1px solid #2a2010;color:#5a4a2a;font-family:'Cinzel',serif;font-size:9px;letter-spacing:.2em;text-transform:uppercase;padding:5px 12px;border-radius:1px;cursor:pointer;transition:all .3s}
      .pcat:hover,.pcat.act{border-color:#c8a96e44;color:#c8a96e}
      .pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
      .pcard{background:#13100a;border:1px solid #2a2010;border-radius:2px;padding:16px 18px;cursor:pointer;transition:border-color .3s,background .3s;position:relative}
      .pcard:hover{border-color:#c8a96e33;background:#161209}
      .pcard.surprise-card{border-color:#3a2040;background:#120e18}
      .pcard.surprise-card:hover{border-color:#7a6aaa55;background:#160d20}
      .picon{font-size:16px;margin-bottom:7px;display:block;color:#5a4a2a}
      .pcard.surprise-card .picon{color:#7a6aaa}
      .pcat-tag{font-family:'Cinzel',serif;font-size:8px;letter-spacing:.25em;text-transform:uppercase;color:#3a2e1a;margin-bottom:4px}
      .pcard.surprise-card .pcat-tag{color:#4a3a5a}
      .plbl{font-family:'Cinzel',serif;font-size:12px;color:#c8a96e;letter-spacing:.04em;margin-bottom:5px}
      .pcard.surprise-card .plbl{color:#9a8aaa}
      .phint{font-size:11px;color:#5a4a2a;font-style:italic;line-height:1.5}
      .pcard.surprise-card .phint{color:#6a5a7a}
      .puse{position:absolute;bottom:12px;right:14px;font-family:'Cinzel',serif;font-size:8px;letter-spacing:.2em;color:#3a2e1a;text-transform:uppercase;transition:color .3s}
      .pcard:hover .puse{color:#c8a96e}
      .pcard.surprise-card:hover .puse{color:#9a8aaa}
      /* read */
      .lpaper{background:#13100a;border:1px solid #2a2010;border-radius:2px;padding:44px clamp(20px,5vw,60px);position:relative;animation:unfold .5s ease}
      .lpaper::after{content:'';position:absolute;top:0;bottom:0;left:0;right:0;background:repeating-linear-gradient(transparent,transparent 27px,#1a1510 28px);pointer-events:none;opacity:.35}
      .lhdr{text-align:center;margin-bottom:36px;position:relative;z-index:1}
      .ltit{font-family:'Cinzel',serif;font-size:17px;color:#c8a96e;letter-spacing:.1em;margin-bottom:8px}
      .lmeta{font-size:11px;color:#5a4a2a;letter-spacing:.08em;line-height:1.7}
      .lbody{font-family:'Crimson Text',Georgia,serif;font-size:17px;line-height:1.9;color:#d8cfb4;white-space:pre-wrap;position:relative;z-index:1}
      .lclosing{margin-top:40px;text-align:right;position:relative;z-index:1;font-style:italic;font-size:13px;color:#7a6a4a}
      .ract{display:flex;justify-content:space-between;align-items:center;margin-top:20px;flex-wrap:wrap;gap:12px}
      .bkbtn,.dlbtn,.pdfbtn{background:none;border:none;cursor:pointer;font-family:'Cinzel',serif;font-size:9px;letter-spacing:.22em;text-transform:uppercase;transition:color .3s;padding:0}
      .bkbtn{color:#5a4a2a}.bkbtn:hover{color:#c8a96e}
      .dlbtn{color:#3a2e1a}.dlbtn:hover{color:#8a3a2a}
      .pdfbtn{color:#4a6a4a;border:1px solid #2a3a2a;padding:6px 14px;border-radius:1px}.pdfbtn:hover{color:#8ac88a;border-color:#4a6a4a}
      @keyframes fi{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
      @keyframes unfold{from{opacity:0;transform:scaleY(.96) translateY(8px)}to{opacity:1;transform:none}}
    `}</style>

      <div className="grain"/><div className="vig"/>

      <header className="hdr">
        <h1>Future Journal</h1>
        <div className="sub">Letters to the self you are becoming</div>
        <div className="div"/>
      </header>

      <nav className="nav">
        {["vault","compose","prompts"].map(v => (
          <button key={v} className={`nb ${view===v?"act":""}`} onClick={()=>{setView(v);setSaved(false);}}>
            {v==="vault"?"The Vault":v==="compose"?"Write a Letter":"Inspiration"}
          </button>
        ))}
      </nav>

      <main className="main">

        {/* ── VAULT ── */}
        {view==="vault" && (
          <div style={{animation:"fi .4s ease"}}>
            {letters.length===0 ? (
              <div className="evlt">
                <div style={{fontSize:36,marginBottom:14,opacity:.25}}>✉</div>
                Your vault is empty.<br/>
                Write your first letter to the future,<br/>or find <span style={{color:"#c8a96e",cursor:"pointer"}} onClick={()=>setView("prompts")}>inspiration in the prompts</span>.
              </div>
            ) : (
              <>
                {unlocked.length>0 && (
                  <>
                    <div className="slbl">Ready to open</div>
                    {unlocked.map(l=>(
                      <div key={l.id} className="lcard ul" onClick={()=>handleOpen(l)}>
                        <SealSVG size={42}/>
                        <div className="cbody">
                          <div className="ctit">{l.title}</div>
                          <div className="cdts">Written <span>{fmtShort(l.writtenOn)}</span> · Arrived <span>{fmtShort(l.deliverOn)}</span></div>
                        </div>
                        <div className="cst stul">Open</div>
                      </div>
                    ))}
                  </>
                )}
                {locked.length>0 && (
                  <>
                    <div className="slbl" style={{marginTop:unlocked.length?28:0}}>Sealed</div>
                    {locked.map(l=>{
                      const d=daysUntil(l.deliverOn);
                      return (
                        <div key={l.id} className="lcard lk">
                          <SealSVG size={42} dim={true}/>
                          <div className="cbody">
                            <div className="ctit">{l.title}</div>
                            {l.surprise
                              ? <div className="cdts">Written <span>{fmtShort(l.writtenOn)}</span> · <span style={{color:"#7a6aaa"}}>Opens on a mystery date</span></div>
                              : <div className="cdts">Written <span>{fmtShort(l.writtenOn)}</span> · Opens <span>{fmtShort(l.deliverOn)}</span></div>
                            }
                            {!l.surprise && <div className="ccd">{d===1?"Opens tomorrow":`${d.toLocaleString()} days remaining`}</div>}
                          </div>
                          <div className={`cst ${l.surprise?"stsu":"stlk"}`}>{l.surprise?"Mystery":"Sealed"}</div>
                        </div>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* ── COMPOSE ── */}
        {view==="compose" && (
          <div style={{animation:"fi .4s ease"}}>
            {saved ? (
              <div className="svmsg">✦ {form.surprise ? "Your letter has been sealed — you won't know when it opens." : "Your letter has been sealed and placed in the vault."} ✦</div>
            ) : (
              <div className="cw">
                <div className="cf">
                  <label className="clbl">Title</label>
                  <input className="ci" placeholder="What do you wish to name this letter?" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} maxLength={80}/>
                </div>

                {/* Surprise Me toggle */}
                <label className="sptog">
                  <input type="checkbox" checked={form.surprise} onChange={e=>setForm(f=>({...f,surprise:e.target.checked,deliverOn:e.target.checked?"":f.deliverOn}))}/>
                  <span className="sptxt">Surprise me — hide the open date</span>
                </label>

                {form.surprise ? (
                  <div className="cf">
                    <div className="surprisepill">✦ A random date between one month and three years away has been chosen. You won't know when this letter opens until it does.</div>
                  </div>
                ) : (
                  <div className="cf">
                    <label className="clbl">Open on</label>
                    <input type="date" className="cdate" min={minDate()} value={form.deliverOn} onChange={e=>setForm(f=>({...f,deliverOn:e.target.value}))}/>
                  </div>
                )}

                <div className="cf">
                  <label className="clbl">Your letter</label>
                  <textarea ref={textRef} className="cta" placeholder="Dear future self…" value={form.body} onChange={e=>setForm(f=>({...f,body:e.target.value}))}/>
                </div>

                <div className="cfooter">
                  <span className="snote">
                    {form.surprise
                      ? "This letter will open on a date only the vault knows."
                      : `Sealed until ${form.deliverOn ? fmt(new Date(form.deliverOn+"T00:00:00").toISOString()) : "the date you choose"}.`}
                  </span>
                  <button className="sbtn" disabled={!form.title.trim()||!form.body.trim()||(!form.surprise&&!form.deliverOn)} onClick={handleSend}>
                    Seal & Send
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── PROMPTS ── */}
        {view==="prompts" && (
          <div style={{animation:"fi .4s ease"}}>
            <div style={{marginBottom:20,color:"#5a4a2a",fontStyle:"italic",fontSize:13,lineHeight:1.6}}>
              Choose a moment in time and let it call a letter out of you.
            </div>
            <div className="pcats">
              {cats.map(c=>(
                <button key={c} className={`pcat ${promptFilter===c?"act":""}`} onClick={()=>setPromptFilter(c)}>{c}</button>
              ))}
            </div>
            <div className="pgrid">
              {filteredPrompts.map((p,i)=>(
                <div key={i} className={`pcard ${p.isSurprise?"surprise-card":""}`} onClick={()=>usePrompt(p)}>
                  <span className="picon">{p.icon}</span>
                  <div className="pcat-tag">{p.category}</div>
                  <div className="plbl">{p.label}</div>
                  <div className="phint">{p.hint}</div>
                  <div className="puse">Use this →</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── READ ── */}
        {view==="read" && activeLetter && (
          <div style={{animation:"fi .5s ease"}}>
            <div className="lpaper">
              <div className="lhdr">
                <div style={{margin:"0 auto 14px",width:56,height:56}}><SealSVG size={56}/></div>
                <div className="ltit">{activeLetter.title}</div>
                <div className="lmeta">
                  Written {fmt(activeLetter.writtenOn)}<br/>
                  {activeLetter.surprise ? "A surprise — arrived today" : `Opened ${fmt(new Date().toISOString())}`}
                </div>
              </div>
              <div className="lbody">{activeLetter.body}</div>
              <div className="lclosing">— Your past self</div>
            </div>
            <div className="ract">
              <button className="bkbtn" onClick={()=>setView("vault")}>← Back to vault</button>
              <button className="pdfbtn" onClick={()=>exportToPDF(activeLetter)}>⬇ Save as PDF</button>
              <button className="dlbtn" onClick={()=>handleDelete(activeLetter.id)}>Delete letter</button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
