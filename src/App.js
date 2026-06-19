import { useState, useRef, useEffect } from "react";

// ============================================================
//  SMART CAMPUS AGENT — SEMO  (v6 — Toufique Hasan)
//  Dashboard · Parking · Shuttle (animated map) · Energy · Events · Classrooms
// ============================================================

async function askClaude(systemPrompt, conversation, newQuestion, onChunk) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.REACT_APP_ANTHROPIC_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: systemPrompt,
      messages: [...conversation, { role: "user", content: newQuestion }],
      stream: true,
    }),
  });
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = decoder.decode(value).split("\n").filter((l) => l.startsWith("data: "));
    for (const line of lines) {
      try {
        const data = JSON.parse(line.slice(6));
        if (data.type === "content_block_delta" && data.delta?.text) {
          fullText += data.delta.text;
          onChunk(fullText);
        }
      } catch {}
    }
  }
  return fullText;
}

// ── Animated typing dots ─────────────────────────────────────
function TypingDots() {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:5, padding:"6px 2px" }}>
      {[0,1,2].map((i) => (
        <div key={i} style={{
          width:8, height:8, borderRadius:"50%", background:"#C41230",
          animation:`typingDot 1.2s ease-in-out ${i*0.2}s infinite`,
        }} />
      ))}
    </div>
  );
}

// ── Shared AI Chat ───────────────────────────────────────────
function AgentChat({ systemPrompt, quickPrompts, placeholder }) {
  const [messages, setMessages]         = useState([{ role:"ai", text:"Hi! Ask me anything 👋" }]);
  const [input, setInput]               = useState("");
  const [loading, setLoading]           = useState(false);
  const [conversation, setConversation] = useState([]);
  const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  async function send(question) {
    const q = question || input.trim();
    if (!q || loading) return;
    setInput(""); setLoading(true);
    setMessages((prev) => [...prev, { role:"user", text:q }, { role:"ai", text:"TYPING" }]);
    try {
      let finalText = "";
      await askClaude(systemPrompt, conversation, q, (chunk) => {
        finalText = chunk;
        setMessages((prev) => { const c=[...prev]; c[c.length-1]={ role:"ai", text:chunk }; return c; });
      });
      setConversation((prev) => [...prev, { role:"user", content:q }, { role:"assistant", content:finalText }]);
    } catch {
      setMessages((prev) => { const c=[...prev]; c[c.length-1]={ role:"ai", text:"❌ Check your API key in .env" }; return c; });
    }
    setLoading(false);
  }

  return (
    <div style={sh.chatBox}>
      <div style={sh.chatHeader}>
        🤖 AI Agent
        <span style={{ display:"flex", alignItems:"center", gap:6, marginLeft:"auto" }}>
          {loading && <span style={{ fontSize:11, color:"#C41230", fontWeight:500 }}>AI is thinking...</span>}
          <span style={sh.poweredBy}>Powered by Claude</span>
        </span>
      </div>
      <div style={sh.chatMessages}>
        {messages.map((m,i) =>
          m.role === "user"
            ? <div key={i} style={sh.userBubble}>{m.text}</div>
            : m.text === "TYPING"
              ? <div key={i} style={sh.aiBubble}><TypingDots /></div>
              : <div key={i} style={sh.aiBubble}>{m.text}</div>
        )}
        <div ref={bottomRef} />
      </div>
      <div style={sh.quickRow}>
        {quickPrompts.map((q) => <button key={q} style={sh.quickBtn} onClick={() => send(q)}>{q}</button>)}
      </div>
      <div style={sh.inputRow}>
        <input style={sh.input} placeholder={placeholder || "Ask me anything..."} value={input}
          onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key==="Enter" && send()} />
        <button style={{ ...sh.sendBtn, opacity: loading ? 0.5 : 1 }} onClick={() => send()} disabled={loading}>
          {loading ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}

// ── Shared Metric Card ───────────────────────────────────────
function MetricCard({ label, value, sub, valueColor }) {
  return (
    <div style={sh.metricCard}>
      <div style={sh.metricLabel}>{label}</div>
      <div style={{ ...sh.metricValue, color: valueColor || "#1a1a18" }}>{value}</div>
      <div style={sh.metricSub}>{sub}</div>
    </div>
  );
}

// ── Shared Bar ───────────────────────────────────────────────
function Bar({ label, pct, color, valLabel }) {
  return (
    <div style={sh.barRow}>
      <div style={sh.barLabel}>{label}</div>
      <div style={sh.barTrack}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:4, transition:"width 1s ease" }} />
      </div>
      <div style={sh.barVal}>{valLabel}</div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  PANEL 0 — DASHBOARD
// ═══════════════════════════════════════════════════════════════
function DashboardPanel({ setActive }) {
  const [time, setTime]           = useState(new Date());
  const [hoveredCard, setHovered] = useState(null);

  useEffect(() => {
    document.title = "SEMO Smart Campus Agent";
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const agentCards = [
    { id:"parking",   icon:"🚗", label:"Parking",    stat:"68%",   statLabel:"Lot A full",      sub:"54 spots open in Lot A",    color:"#16a34a", alert:false },
    { id:"shuttle",   icon:"🚌", label:"Shuttle",    stat:"2 min", statLabel:"Route 1 arriving", sub:"Route 2 delayed 4 min",     color:"#d97706", alert:true  },
    { id:"energy",    icon:"⚡", label:"Energy",     stat:"3.2MW", statLabel:"Current draw",     sub:"12% above average today",   color:"#dc2626", alert:true  },
    { id:"events",    icon:"📅", label:"Events",     stat:"11",    statLabel:"Events today",     sub:"Career Fair starts 10 AM",  color:"#6366f1", alert:false },
    { id:"classroom", icon:"🏫", label:"Classrooms", stat:"34",    statLabel:"Rooms available",  sub:"AH 102, 201, 305 open now", color:"#16a34a", alert:false },
  ];

  const alerts = [
    { type:"red",    icon:"🔴", text:"Lot C is 92% full — redirect students to Lot A",      time:"Just now"  },
    { type:"yellow", icon:"🟡", text:"Route 2 running 4 minutes behind schedule",            time:"2 min ago" },
    { type:"red",    icon:"🔴", text:"Dempster Hall energy usage critically high (90%)",     time:"5 min ago" },
    { type:"green",  icon:"🟢", text:"34 classrooms currently available for student use",    time:"Live"      },
    { type:"yellow", icon:"🟡", text:"Career Fair at 10 AM — expect high parking demand",    time:"8 min ago" },
  ];

  return (
    <div>
      {/* HERO */}
      <div style={d.hero}>
        <div style={{ position:"absolute", width:350, height:350, borderRadius:"50%", background:"rgba(255,255,255,0.04)", top:-100, right:220, pointerEvents:"none" }} />
        <div style={{ position:"absolute", width:220, height:220, borderRadius:"50%", background:"rgba(255,255,255,0.05)", bottom:-80, right:80, pointerEvents:"none" }} />
        <div style={d.heroLeft}>
          <div style={d.seLabel}>⭐ SOUTHEAST MISSOURI STATE UNIVERSITY</div>
          <div style={d.heroTitle}>Smart Campus<br/>Agent System</div>
          <div style={d.heroSub}>AI-powered campus intelligence — monitoring parking, shuttles,<br/>energy, events and classrooms in real time.</div>
          <div style={d.heroBadges}>
            <span style={d.badge}><span style={{ display:"inline-block", width:7, height:7, borderRadius:"50%", background:"#4ade80", marginRight:5, animation:"pulse 2s infinite" }}/>All Systems Online</span>
            <span style={d.badge}>🤖 5 AI Agents Active</span>
            <span style={d.badge}>📡 Live Data Feed</span>
            <span style={d.badge}>⚠ 3 Active Alerts</span>
          </div>
        </div>
        <div style={d.heroRight}>
          <div style={d.clockBox}>
            <div style={d.clockTime}>{time.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit", second:"2-digit" })}</div>
            <div style={d.clockDate}>{time.toLocaleDateString([], { weekday:"long", month:"long", day:"numeric" })}</div>
            <div style={d.clockYear}>{time.toLocaleDateString([], { year:"numeric" })}</div>
            <div style={{ height:1, background:"rgba(255,255,255,0.15)", margin:"10px 0" }} />
            <div style={d.clockSub}>📍 Cape Girardeau, Missouri</div>
          </div>
        </div>
      </div>

      {/* STATS */}
      <div style={d.statsRow}>
        {[
          { label:"Total Students", value:"11,500+", icon:"👨‍🎓", color:"#C41230" },
          { label:"Campus Acres",   value:"400",     icon:"🌳",   color:"#16a34a" },
          { label:"Buildings",      value:"58",      icon:"🏛",   color:"#6366f1" },
          { label:"Parking Spots",  value:"252",     icon:"🚗",   color:"#d97706" },
          { label:"Shuttle Routes", value:"4",       icon:"🚌",   color:"#0891b2" },
          { label:"Active Alerts",  value:"3",       icon:"🔔",   color:"#dc2626" },
        ].map((s) => (
          <div key={s.label} style={d.statCard}>
            <div style={{ fontSize:26, marginBottom:8 }}>{s.icon}</div>
            <div style={{ fontSize:20, fontWeight:800, color:s.color, marginBottom:4 }}>{s.value}</div>
            <div style={{ fontSize:10, color:"#aaa", textTransform:"uppercase", letterSpacing:"0.05em" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* AGENT CARDS */}
      <div style={{ display:"flex", alignItems:"baseline", gap:10, marginBottom:14 }}>
        <div style={{ fontSize:15, fontWeight:700, color:"#1a1a18" }}>🤖 Live Agent Status</div>
        <div style={{ fontSize:12, color:"#aaa" }}>Click any agent to open its full panel</div>
      </div>
      <div style={d.agentGrid}>
        {agentCards.map((a) => (
          <div key={a.id}
            style={{ ...d.agentCard, transform: hoveredCard===a.id ? "translateY(-6px)" : "translateY(0)", boxShadow: hoveredCard===a.id ? "0 16px 40px rgba(0,0,0,0.13)" : "0 1px 4px rgba(0,0,0,0.06)", transition:"all 0.2s ease" }}
            onClick={() => setActive(a.id)}
            onMouseEnter={() => setHovered(a.id)}
            onMouseLeave={() => setHovered(null)}
          >
            {a.alert
              ? <div style={{ position:"absolute", top:12, right:12, width:10, height:10, borderRadius:"50%", background:"#dc2626", animation:"pulse 1.5s infinite" }} />
              : <div style={{ position:"absolute", top:12, right:12, width:10, height:10, borderRadius:"50%", background:"#22c55e" }} />
            }
            <div style={{ fontSize:32, marginBottom:10 }}>{a.icon}</div>
            <div style={{ fontSize:10, color:"#aaa", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6, fontWeight:600 }}>{a.label} Agent</div>
            <div style={{ fontSize:30, fontWeight:900, color:a.color, marginBottom:2, letterSpacing:"-0.02em" }}>{a.stat}</div>
            <div style={{ fontSize:11, color:"#555", fontWeight:600, marginBottom:6 }}>{a.statLabel}</div>
            <div style={{ fontSize:11, color:"#aaa", marginBottom:16, lineHeight:1.5 }}>{a.sub}</div>
            <div style={{ fontSize:11, fontWeight:700, color:a.color }}>Open Agent →</div>
          </div>
        ))}
      </div>

      {/* BOTTOM ROW */}
      <div style={sh.grid2}>
        <div style={sh.card}>
          <div style={{ ...sh.cardTitle, fontSize:15, marginBottom:16 }}>🔔 Live Campus Alerts</div>
          {alerts.map((a,i) => (
            <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start", padding:"10px 12px", borderRadius:8,
              background: a.type==="red" ? "#fff5f5" : a.type==="yellow" ? "#fffbeb" : "#f0fdf4",
              marginBottom:8, border:`1px solid ${a.type==="red"?"#fecdd3":a.type==="yellow"?"#fde68a":"#bbf7d0"}` }}>
              <span style={{ fontSize:14, marginTop:1 }}>{a.icon}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, color:"#1a1a18", fontWeight:500, lineHeight:1.4 }}>{a.text}</div>
                <div style={{ fontSize:11, color:"#aaa", marginTop:3 }}>{a.time}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={sh.card}>
          <div style={{ ...sh.cardTitle, fontSize:15, marginBottom:16 }}>📊 Campus Overview</div>
          <Bar label="Parking full"    pct={78} color="#dc2626" valLabel="78%" />
          <Bar label="Energy usage"    pct={72} color="#d97706" valLabel="3.2 MW" />
          <Bar label="Shuttle on-time" pct={75} color="#16a34a" valLabel="75%" />
          <Bar label="Rooms in use"    pct={41} color="#6366f1" valLabel="41%" />
          <Bar label="Events today"    pct={55} color="#C41230" valLabel="11 total" />
          <div style={{ marginTop:16, padding:"14px 16px", background:"linear-gradient(135deg,#fff4f5,#fff)", borderRadius:10, border:"1px solid #fecdd3" }}>
            <div style={{ fontSize:12, fontWeight:700, color:"#C41230", marginBottom:5 }}>🎓 About This System</div>
            <div style={{ fontSize:11, color:"#888", lineHeight:1.7 }}>AI-powered multi-agent system built for SEMO. Monitors parking, shuttles, energy, events and classrooms using Claude AI + React.</div>
          </div>
        </div>
      </div>

      <AgentChat
        systemPrompt={`You are the SEMO Smart Campus Master AI for Southeast Missouri State University.
PARKING: Lot A 68% (54 open), Lot B 74% (26 open), Lot C 92% (5 open — nearly full!), EV 3/8 open.
SHUTTLE: Route 1 ETA 2 min on time, Route 2 ETA 9 min DELAYED 4 min, Routes 3&4 on time.
ENERGY: 3.2 MW total (12% above avg), Solar 0.8 MW, Dempster Hall critically high at 90%.
EVENTS: CS Career Fair 10AM, Jazz Concert 12:30PM, Redhawks game 4PM, Study Abroad 5:30PM, Intl Night 7PM.
CLASSROOMS: 34 rooms open — AH 102, 201, 305 available now. 16 empty rooms with lights on.
Be friendly, professional, specific.`}
        placeholder="Ask me anything about SEMO campus..."
        quickPrompts={["Campus summary","Best parking now?","Next shuttle?","Open study rooms?"]}
      />

      {/* FOOTER */}
      <div style={d.footer}>
        <div style={d.footerLeft}>
          <div style={d.footerBadge}>SE</div>
          <div>
            <div style={d.footerTitle}>SEMO Smart Campus Agent System</div>
            <div style={d.footerSub}>Southeast Missouri State University · Cape Girardeau, MO</div>
          </div>
        </div>
        <div style={d.footerRight}>
          <div style={d.footerBuilt}>Designed & Built by</div>
          <div style={d.footerName}>Toufique Hasan</div>
          <div style={d.footerStack}>React · Claude AI · Anthropic API</div>
        </div>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  PANEL 1 — PARKING
// ═══════════════════════════════════════════════════════════════
const LOTS = [
  { id:"A",  name:"Lot A — Academic",   total:80,  open:54 },
  { id:"B",  name:"Lot B — Rec Center", total:100, open:26 },
  { id:"C",  name:"Lot C — Dorms",      total:64,  open:5  },
  { id:"EV", name:"EV Stations",         total:8,   open:3  },
];
const SPOTS = Array.from({ length:30 }, (_,i) => {
  if (i < 2) return "handicap";
  if ([4,9,14].includes(i)) return "ev";
  return Math.random() < 0.68 ? "open" : "taken";
});
const SPOT_COLORS = {
  open:    { bg:"#dcfce7", border:"#86efac", color:"#166534", label:"" },
  taken:   { bg:"#fee2e2", border:"#fca5a5", color:"#991b1b", label:"" },
  ev:      { bg:"#dbeafe", border:"#93c5fd", color:"#1e40af", label:"⚡" },
  handicap:{ bg:"#f3e8ff", border:"#c4b5fd", color:"#6b21a8", label:"♿" },
};

function ParkingPanel() {
  useEffect(() => { document.title = "Parking · SEMO Smart Campus"; }, []);
  return (
    <div>
      <div style={sh.pageHeader}>
        <div style={sh.pageTitle}>🚗 Parking Agent</div>
        <div style={sh.pageSub}>Real-time availability · Predictive analytics</div>
      </div>
      <div style={sh.metricsRow}>
        {LOTS.map((lot) => {
          const pct   = Math.round(((lot.total - lot.open) / lot.total) * 100);
          const color = pct > 85 ? "#dc2626" : pct > 65 ? "#d97706" : "#16a34a";
          return <MetricCard key={lot.id} label={lot.name} value={`${pct}%`} sub={`${lot.open}/${lot.total} open`} valueColor={color} />;
        })}
      </div>
      <div style={sh.grid2}>
        <div style={sh.card}>
          <div style={sh.cardTitle}>📍 Lot A — Live spot view</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:5, marginBottom:12 }}>
            {SPOTS.map((type,i) => {
              const c = SPOT_COLORS[type];
              return <div key={i} style={{ height:28, borderRadius:4, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, background:c.bg, border:`1px solid ${c.border}`, color:c.color }}>{c.label || i+1}</div>;
            })}
          </div>
          <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
            {Object.entries(SPOT_COLORS).map(([type,c]) => (
              <span key={type} style={{ display:"flex", alignItems:"center", gap:4, fontSize:11, color:"#888" }}>
                <span style={{ width:10, height:10, borderRadius:2, background:c.bg, border:`1px solid ${c.border}`, display:"inline-block" }} />
                {type.charAt(0).toUpperCase()+type.slice(1)}
              </span>
            ))}
          </div>
        </div>
        <div style={sh.card}>
          <div style={sh.cardTitle}>📊 Predicted fullness (next 3 hrs)</div>
          {[{time:"Now",pct:78,color:"#dc2626"},{time:"1:00 PM",pct:58,color:"#d97706"},{time:"2:00 PM",pct:41,color:"#16a34a"},{time:"3:00 PM",pct:35,color:"#16a34a"}].map((p) =>
            <Bar key={p.time} label={p.time} pct={p.pct} color={p.color} valLabel={`${p.pct}%`} />
          )}
          <p style={{ fontSize:11, color:"#aaa", marginTop:12 }}>Based on class schedule + historical patterns</p>
        </div>
      </div>
      <AgentChat
        systemPrompt="You are the SEMO Parking Agent. Lot A: 54/80 open (68%). Lot B: 26/100 (74%). Lot C: 5/64 (92%, nearly full!). EV: 3/8. Parking eases after 2 PM. Be friendly and specific."
        placeholder="Ask about parking..."
        quickPrompts={["Where should I park now?","Best EV spot?","When will Lot C free up?","Accessible parking?"]}
      />
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  PANEL 2 — SHUTTLE with ANIMATED LIVE MAP
// ═══════════════════════════════════════════════════════════════

// All 4 routes with stop coordinates mapped to SVG canvas
const SHUTTLE_ROUTES = [
  { name:"Route 1", color:"#C41230", delay:0, stops:[
    { label:"Main Gate",     x:85,  y:210, eta:"✓ Done",   done:true  },
    { label:"Rec Center",    x:170, y:100, eta:"✓ Done",   done:true  },
    { label:"Academic Hall", x:250, y:160, eta:"→ 2 min",  active:true},
    { label:"Dorms",         x:240, y:278, eta:"10 min"               },
    { label:"Kent Library",  x:415, y:160, eta:"18 min"               },
  ]},
  { name:"Route 2", color:"#d97706", delay:4, stops:[
    { label:"Kent Library",  x:415, y:160, eta:"✓ Done",   done:true  },
    { label:"Science Bldg",  x:510, y:100, eta:"→ 9 min",  active:true},
    { label:"Dorms",         x:240, y:278, eta:"17 min"               },
    { label:"Main Gate",     x:85,  y:210, eta:"25 min"               },
  ]},
  { name:"Route 3", color:"#6366f1", delay:0, stops:[
    { label:"Dorms",         x:240, y:278, eta:"✓ Done",   done:true  },
    { label:"Univ. Center",  x:325, y:193, eta:"→ 5 min",  active:true},
    { label:"Academic Hall", x:250, y:160, eta:"12 min"               },
    { label:"Main Gate",     x:85,  y:210, eta:"20 min"               },
  ]},
  { name:"Route 4", color:"#0891b2", delay:0, stops:[
    { label:"Main Gate",     x:85,  y:210, eta:"✓ Done",   done:true  },
    { label:"Show Me Ctr",   x:430, y:278, eta:"→ 7 min",  active:true},
    { label:"Kent Library",  x:415, y:160, eta:"15 min"               },
    { label:"Dorms",         x:240, y:278, eta:"22 min"               },
  ]},
];

function ShuttleMap() {
  const [activeRoute, setActiveRoute] = useState(0);
  const busRef    = useRef(null);
  const glowRef   = useRef(null);
  const iconRef   = useRef(null);
  const animRef   = useRef(null);
  const svgRef    = useRef(null);

  const route = SHUTTLE_ROUTES[activeRoute];

  // Animate the bus along waypoints
  useEffect(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const waypoints = route.stops.filter(s => s.done || s.active);
    if (waypoints.length < 2) {
      moveBus(waypoints[0].x, waypoints[0].y);
      return;
    }
    let seg = 0, t = 0;
    const speed = 0.004;
    function step() {
      const a = waypoints[seg];
      const b = waypoints[(seg + 1) % waypoints.length];
      t += speed;
      if (t >= 1) { t = 0; seg = (seg + 1) % (waypoints.length - 1); }
      moveBus(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      animRef.current = requestAnimationFrame(step);
    }
    step();
    return () => cancelAnimationFrame(animRef.current);
  }, [activeRoute]);

  function moveBus(x, y) {
    const g = busRef.current;
    const glow = glowRef.current;
    const icon = iconRef.current;
    if (!g) return;
    g.setAttribute("transform", `translate(${x},${y})`);
    if (glow) glow.setAttribute("fill", route.color);
    if (icon) { icon.setAttribute("x", 0); icon.setAttribute("y", 0); }
  }

  // Build SVG path string for route
  const pathD = route.stops.map((s,i) => `${i===0?"M":"L"}${s.x},${s.y}`).join(" ");

  return (
    <div style={{ ...sh.card, padding:0, overflow:"hidden", marginBottom:16 }}>
      {/* Header */}
      <div style={{ padding:"14px 18px", borderBottom:"1px solid #f0ede6", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ fontSize:13, fontWeight:700, color:"#1a1a18" }}>🗺 SEMO Campus — Live Shuttle Tracker</div>
        <div style={{ display:"flex", gap:6 }}>
          {SHUTTLE_ROUTES.map((r,i) => (
            <button key={i} onClick={() => setActiveRoute(i)} style={{
              padding:"4px 12px", borderRadius:20, fontSize:11, fontWeight:600, cursor:"pointer",
              border:`1px solid ${activeRoute===i ? r.color : "#e0ddd6"}`,
              background: activeRoute===i ? r.color : "#fff",
              color: activeRoute===i ? "#fff" : "#555",
              transition:"all .15s",
            }}>{r.name}</button>
          ))}
        </div>
      </div>

      {/* Animated SVG Map */}
      <svg ref={svgRef} width="100%" viewBox="0 0 600 340" style={{ display:"block", background:"#f8f8f6" }}>
        {/* Road grid */}
        <line x1="0" y1="210" x2="600" y2="210" stroke="#e8e6e0" strokeWidth="8" />
        <line x1="300" y1="0"   x2="300" y2="340" stroke="#e8e6e0" strokeWidth="8" />
        <line x1="0" y1="100"  x2="600" y2="100" stroke="#e8e6e0" strokeWidth="4" />
        <line x1="0" y1="310"  x2="600" y2="310" stroke="#e8e6e0" strokeWidth="4" />
        <line x1="150" y1="0"  x2="150" y2="340" stroke="#e8e6e0" strokeWidth="4" />
        <line x1="450" y1="0"  x2="450" y2="340" stroke="#e8e6e0" strokeWidth="4" />

        {/* Campus buildings */}
        <rect x="190" y="125" width="95"  height="55" rx="6" fill="#e8e6e0" />
        <rect x="355" y="125" width="85"  height="55" rx="6" fill="#e8e6e0" />
        <rect x="190" y="245" width="75"  height="50" rx="6" fill="#e8e6e0" />
        <rect x="360" y="245" width="100" height="50" rx="6" fill="#e8e6e0" />
        <rect x="280" y="165" width="65"  height="40" rx="6" fill="#ede9e0" />

        {/* Building labels */}
        <text x="237" y="156" textAnchor="middle" fontSize="9" fill="#aaa" fontFamily="system-ui" fontWeight="600">Academic Hall</text>
        <text x="397" y="156" textAnchor="middle" fontSize="9" fill="#aaa" fontFamily="system-ui" fontWeight="600">Kent Library</text>
        <text x="227" y="274" textAnchor="middle" fontSize="9" fill="#aaa" fontFamily="system-ui" fontWeight="600">Dorms</text>
        <text x="410" y="274" textAnchor="middle" fontSize="9" fill="#aaa" fontFamily="system-ui" fontWeight="600">Show Me Ctr</text>
        <text x="312" y="189" textAnchor="middle" fontSize="9" fill="#aaa" fontFamily="system-ui" fontWeight="600">Univ. Center</text>

        {/* Route path (dashed) */}
        <path d={pathD} fill="none" stroke={route.color} strokeWidth="2.5" strokeDasharray="6 4" opacity="0.7" />

        {/* Stop markers */}
        {route.stops.map((s,i) => (
          <g key={i}>
            {s.active && (
              <circle cx={s.x} cy={s.y} r="13" fill={route.color} opacity="0.15">
                <animate attributeName="r" values="10;16;10" dur="1.5s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.2;0.05;0.2" dur="1.5s" repeatCount="indefinite" />
              </circle>
            )}
            <circle
              cx={s.x} cy={s.y}
              r={s.active ? 8 : 6}
              fill={s.done ? "#ccc" : s.active ? route.color : "#fff"}
              stroke={s.done ? "#bbb" : route.color}
              strokeWidth={s.active ? 2.5 : 1.5}
            />
            {s.done && <text x={s.x} y={s.y+1} textAnchor="middle" dominantBaseline="central" fontSize="8" fill="#fff" fontFamily="system-ui">✓</text>}
            <text
              x={s.x}
              y={s.y + (s.y < 140 ? 18 : -16)}
              textAnchor="middle"
              fontSize="10"
              fill={s.active ? route.color : "#888"}
              fontFamily="system-ui"
              fontWeight={s.active ? "700" : "600"}
            >{s.label}</text>
            {s.active && (
              <text x={s.x} y={s.y + (s.y < 140 ? 30 : -28)} textAnchor="middle" fontSize="9" fill={route.color} fontFamily="system-ui">{s.eta}</text>
            )}
          </g>
        ))}

        {/* Animated Bus */}
        <g ref={busRef}>
          <circle ref={glowRef} r="16" fill={route.color} opacity="0.15" />
          <circle r="11" fill={route.color} stroke="#fff" strokeWidth="2.5" />
          <text ref={iconRef} x="0" y="0" textAnchor="middle" dominantBaseline="central" fontSize="12">🚌</text>
        </g>
      </svg>

      {/* Status bar */}
      <div style={{ padding:"12px 18px", background:"#fff", borderTop:"1px solid #f0ede6", display:"flex", alignItems:"center", gap:16, flexWrap:"wrap" }}>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          <div style={{ width:8, height:8, borderRadius:"50%", background:route.color, animation:"pulse 1.5s infinite" }} />
          <span style={{ fontSize:12, fontWeight:700, color:"#1a1a18" }}>
            {route.name} · En route to {route.stops.find(s => s.active)?.label}
          </span>
        </div>
        <div style={{ marginLeft:"auto", display:"flex", gap:10, alignItems:"center" }}>
          <span style={{ fontSize:11, color:"#888" }}>Next: {route.stops.find(s => s.active)?.eta}</span>
          <span style={{
            fontSize:11, padding:"2px 10px", borderRadius:10, fontWeight:600,
            background: route.delay > 0 ? "#fef3c7" : "#dcfce7",
            color: route.delay > 0 ? "#92400e" : "#166534",
          }}>
            {route.delay > 0 ? `⚠ +${route.delay} min late` : "✓ On Time"}
          </span>
        </div>
      </div>

      {/* Stop list grid */}
      <div style={{ padding:"12px 18px 16px", background:"#fafaf8", display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))", gap:8 }}>
        {route.stops.map((s,i) => (
          <div key={i} style={{ background:"#fff", border:`1px solid ${s.active ? route.color : "#ede9e0"}`, borderRadius:8, padding:"8px 10px", display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:8, height:8, borderRadius:"50%", flexShrink:0, background: s.done ? "#ccc" : s.active ? route.color : "#e0ddd6", animation: s.active ? "pulse 1.5s infinite" : "none" }} />
            <div>
              <div style={{ fontSize:11, fontWeight:700, color: s.active ? route.color : "#1a1a18" }}>{s.label}</div>
              <div style={{ fontSize:10, color:"#aaa" }}>{s.eta}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ShuttlePanel() {
  useEffect(() => { document.title = "Shuttle · SEMO Smart Campus"; }, []);
  return (
    <div>
      <div style={sh.pageHeader}>
        <div style={sh.pageTitle}>🚌 Shuttle Agent</div>
        <div style={sh.pageSub}>Live routes · Animated tracker · Campus navigation</div>
      </div>

      <div style={sh.metricsRow}>
        <MetricCard label="Active Shuttles" value="4"     sub="all running"         valueColor="#16a34a" />
        <MetricCard label="Route 1 ETA"     value="2 min" sub="Academic Hall stop"  valueColor="#16a34a" />
        <MetricCard label="Route 2 ETA"     value="9 min" sub="⚠ 4 min delay"     valueColor="#d97706" />
        <MetricCard label="Riders Today"    value="412"   sub="↑ 8% vs Monday" />
      </div>

      {/* Animated live tracker */}
      <ShuttleMap />

      {/* All routes ETAs */}
      <div style={{ ...sh.card, marginBottom:16 }}>
        <div style={sh.cardTitle}>🕐 All routes — next arrival</div>
        {SHUTTLE_ROUTES.map((r,i) => {
          const active = r.stops.find(s => s.active);
          const color  = r.delay > 0 ? "#d97706" : "#16a34a";
          const etaMin = parseInt(active?.eta) || (i+1)*2;
          return <Bar key={i} label={r.name} pct={Math.min((etaMin/20)*100,100)} color={color} valLabel={`${active?.eta||""}${r.delay?" ⚠":""}`} />;
        })}
      </div>

      <AgentChat
        systemPrompt="You are the SEMO Shuttle Agent. Route 1: Main Gate→Rec→Academic Hall→Dorms→Library, ETA 2 min, on time. Route 2: Library→Science→Dorms→Main Gate, ETA 9 min, DELAYED 4 min. Route 3: Dorms→Univ Center→Academic→Main Gate, ETA 5 min, on time. Route 4: Main Gate→Show Me Center→Library→Dorms, ETA 7 min, on time. Help students get around campus."
        placeholder="Ask about shuttle routes..."
        quickPrompts={["Get me to the library","Route to dorms?","Is Route 2 delayed?","Last shuttle tonight?"]}
      />
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  PANEL 3 — ENERGY
// ═══════════════════════════════════════════════════════════════
const BUILDINGS = [
  { name:"Dempster Hall", pct:90, level:"High",   color:"#dc2626" },
  { name:"Academic Hall", pct:65, level:"Medium", color:"#d97706" },
  { name:"Kent Library",  pct:42, level:"Low",    color:"#16a34a" },
  { name:"Rec Center",    pct:55, level:"Medium", color:"#d97706" },
  { name:"Dorms A–D",     pct:72, level:"Medium", color:"#d97706" },
];

function EnergyPanel() {
  useEffect(() => { document.title = "Energy · SEMO Smart Campus"; }, []);
  return (
    <div>
      <div style={sh.pageHeader}>
        <div style={sh.pageTitle}>⚡ Energy Agent</div>
        <div style={sh.pageSub}>Usage monitoring · Optimization recommendations</div>
      </div>
      <div style={sh.metricsRow}>
        <MetricCard label="Total Usage Now" value="3.2 MW" sub="↑ 12% vs average"  valueColor="#d97706" />
        <MetricCard label="Solar Generated" value="0.8 MW" sub="25% of total"       valueColor="#16a34a" />
        <MetricCard label="Today's Cost"    value="$1,840" sub="est. $4,200 by EOD" />
        <MetricCard label="CO₂ Saved"       value="0.4 t"  sub="vs baseline today"  valueColor="#16a34a" />
      </div>
      <div style={sh.grid2}>
        <div style={sh.card}>
          <div style={sh.cardTitle}>🏛 Usage by building</div>
          {BUILDINGS.map((b) => <Bar key={b.name} label={b.name} pct={b.pct} color={b.color} valLabel={b.level} />)}
        </div>
        <div style={sh.card}>
          <div style={sh.cardTitle}>💡 Optimization tips</div>
          {[
            { icon:"🌡", title:"HVAC pre-cool scheduling",     desc:"Pre-cool by 7 AM — saves est. $180/day" },
            { icon:"💡", title:"16 empty rooms with lights on", desc:"Auto-off saves ~$40/day instantly"      },
            { icon:"☀️", title:"Expand solar to Lot A canopy",  desc:"Projected +0.3 MW, ROI in 4.2 years"   },
          ].map((tip,i) => (
            <div key={i} style={{ display:"flex", gap:10, padding:"10px 12px", background:"#fafaf8", borderRadius:8, border:"1px solid #ede9e0", marginBottom:10 }}>
              <span style={{ fontSize:20 }}>{tip.icon}</span>
              <div>
                <div style={{ fontSize:13, fontWeight:700, color:"#1a1a18", marginBottom:2 }}>{tip.title}</div>
                <div style={{ fontSize:11, color:"#888" }}>{tip.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <AgentChat
        systemPrompt="You are the SEMO Energy Agent. Total: 3.2 MW (12% above avg). Solar: 0.8 MW (25%). Dempster: 90% HIGH. Academic: 65%. Library: 42%. Rec: 55%. Dorms: 72%. 16 empty rooms lit. Cost today: $1,840, projected $4,200."
        placeholder="Ask about energy usage..."
        quickPrompts={["Why is Dempster so high?","How much can we save?","Solar expansion ROI?","Peak usage hours?"]}
      />
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  PANEL 4 — EVENTS
// ═══════════════════════════════════════════════════════════════
const EVENTS = [
  { time:"10:00 AM", name:"CS & Engineering Career Fair", location:"Ballroom, University Center", category:"Academic", badge:{ bg:"#dbeafe", color:"#1e40af" } },
  { time:"12:30 PM", name:"Jazz Ensemble Concert",         location:"Bedell Performance Hall",    category:"Music",    badge:{ bg:"#f3e8ff", color:"#6b21a8" } },
  { time:"4:00 PM",  name:"Redhawks vs. UT Martin",        location:"Show Me Center",             category:"Sports",   badge:{ bg:"#fee2e2", color:"#991b1b" } },
  { time:"5:30 PM",  name:"Study Abroad Info Session",      location:"Magill Hall 202",            category:"Academic", badge:{ bg:"#dbeafe", color:"#1e40af" } },
  { time:"7:00 PM",  name:"International Students Night",   location:"Crisp Museum",               category:"Social",   badge:{ bg:"#dcfce7", color:"#166534" } },
];

function EventsPanel() {
  useEffect(() => { document.title = "Events · SEMO Smart Campus"; }, []);
  return (
    <div>
      <div style={sh.pageHeader}>
        <div style={sh.pageTitle}>📅 Events Agent</div>
        <div style={sh.pageSub}>Today's schedule · Personalized recommendations</div>
      </div>
      <div style={sh.metricsRow}>
        <MetricCard label="Events Today"   value="11"   sub="3 starting soon" />
        <MetricCard label="Largest Event"  value="340"  sub="seats, Show Me Center" />
        <MetricCard label="Parking Impact" value="High" sub="Lot B affected 4–7 PM" valueColor="#d97706" />
        <MetricCard label="Picks For You"  value="3"    sub="based on your major"   valueColor="#C41230" />
      </div>
      <div style={{ ...sh.card, marginBottom:16 }}>
        <div style={sh.cardTitle}>📋 Today's schedule</div>
        {EVENTS.map((e,i) => (
          <div key={i} style={{ display:"flex", gap:12, padding:"12px 0", borderBottom: i<EVENTS.length-1 ? "1px solid #f0ede6" : "none", alignItems:"center" }}>
            <div style={{ fontSize:12, color:"#aaa", minWidth:60, flexShrink:0 }}>{e.time}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:700, color:"#1a1a18", marginBottom:2 }}>{e.name}</div>
              <div style={{ fontSize:11, color:"#888" }}>📍 {e.location}</div>
            </div>
            <span style={{ fontSize:10, padding:"3px 9px", borderRadius:20, background:e.badge.bg, color:e.badge.color, fontWeight:600, whiteSpace:"nowrap" }}>{e.category}</span>
          </div>
        ))}
      </div>
      <AgentChat
        systemPrompt="You are the SEMO Events Agent. Today: 10AM CS Career Fair (Ballroom), 12:30PM Jazz Concert (Bedell), 4PM Redhawks vs UT Martin (Show Me, 340 seats), 5:30PM Study Abroad (Magill 202), 7PM Intl Night (Crisp Museum). Lot B impacted 4–7 PM. Be enthusiastic!"
        placeholder="Ask about campus events..."
        quickPrompts={["Events for CS students","What's on tonight?","Career fair details?","Parking for the game?"]}
      />
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  PANEL 5 — CLASSROOMS
// ═══════════════════════════════════════════════════════════════
const ROOMS = [
  { id:"AH 101", cap:30, occ:28, status:"busy", next:"Free 2pm"   },
  { id:"AH 102", cap:24, occ:0,  status:"free", next:"Open now"   },
  { id:"AH 110", cap:40, occ:35, status:"busy", next:"Free 1pm"   },
  { id:"AH 201", cap:20, occ:0,  status:"free", next:"Open now"   },
  { id:"AH 202", cap:20, occ:18, status:"busy", next:"Free 3pm"   },
  { id:"AH 210", cap:50, occ:0,  status:"soon", next:"Class @1pm" },
  { id:"AH 301", cap:35, occ:30, status:"busy", next:"Free 2pm"   },
  { id:"AH 305", cap:15, occ:0,  status:"free", next:"Open now"   },
  { id:"AH 310", cap:60, occ:52, status:"busy", next:"Free 4pm"   },
];
const STATUS_STYLE = {
  free: { color:"#16a34a", label:"Available",     bar:"#16a34a" },
  busy: { color:"#dc2626", label:"In class",      bar:"#dc2626" },
  soon: { color:"#d97706", label:"Starting soon", bar:"#d97706" },
};

function ClassroomPanel() {
  useEffect(() => { document.title = "Classrooms · SEMO Smart Campus"; }, []);
  return (
    <div>
      <div style={sh.pageHeader}>
        <div style={sh.pageTitle}>🏫 Classroom Agent</div>
        <div style={sh.pageSub}>Room availability · Study space finder</div>
      </div>
      <div style={sh.metricsRow}>
        <MetricCard label="Rooms In Use"    value="24"  sub="of 58 total" />
        <MetricCard label="Available Now"   value="34"  sub="rooms open"          valueColor="#16a34a" />
        <MetricCard label="Avg Occupancy"   value="61%" sub="when in use" />
        <MetricCard label="Lights On Empty" value="16"  sub="flagged for savings"  valueColor="#dc2626" />
      </div>
      <div style={{ ...sh.card, marginBottom:16 }}>
        <div style={sh.cardTitle}>🚪 Academic Hall — room status</div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))", gap:10 }}>
          {ROOMS.map((r) => {
            const pct = Math.round((r.occ/r.cap)*100);
            const st  = STATUS_STYLE[r.status];
            return (
              <div key={r.id} style={{ border:"1px solid #ede9e0", borderRadius:10, padding:"12px 14px" }}>
                <div style={{ fontSize:13, fontWeight:700, color:"#1a1a18", marginBottom:2 }}>{r.id}</div>
                <div style={{ fontSize:11, color:st.color, marginBottom:8 }}>{st.label}</div>
                <div style={{ height:4, borderRadius:2, background:"#f0ede6", overflow:"hidden", marginBottom:5 }}>
                  <div style={{ height:"100%", width:`${pct}%`, background:st.bar, borderRadius:2 }} />
                </div>
                <div style={{ fontSize:10, color:"#aaa" }}>{r.occ}/{r.cap} seats · {r.next}</div>
              </div>
            );
          })}
        </div>
      </div>
      <AgentChat
        systemPrompt="You are the SEMO Classroom Agent. AH 101: busy 28/30, free 2pm. AH 102: OPEN 0/24. AH 110: busy 35/40, free 1pm. AH 201: OPEN 0/20. AH 202: busy 18/20, free 3pm. AH 210: OPEN 0/50 but class at 1pm. AH 301: busy 30/35, free 2pm. AH 305: OPEN 0/15. AH 310: busy 52/60, free 4pm."
        placeholder="Find a study room..."
        quickPrompts={["Room for 6 people now?","Quiet solo study room?","Free all afternoon?","Biggest available room?"]}
      />
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  SIDEBAR NAV CONFIG
// ═══════════════════════════════════════════════════════════════
const PANELS = [
  { id:"dashboard", label:"Dashboard",  icon:"🏠", component:DashboardPanel,  alert:false },
  { id:"parking",   label:"Parking",    icon:"🚗", component:ParkingPanel,    alert:false },
  { id:"shuttle",   label:"Shuttle",    icon:"🚌", component:ShuttlePanel,    alert:true  },
  { id:"energy",    label:"Energy",     icon:"⚡", component:EnergyPanel,     alert:true  },
  { id:"events",    label:"Events",     icon:"📅", component:EventsPanel,     alert:false },
  { id:"classroom", label:"Classrooms", icon:"🏫", component:ClassroomPanel,  alert:false },
];


// ═══════════════════════════════════════════════════════════════
//  ROOT APP
// ═══════════════════════════════════════════════════════════════
export default function App() {
  const [active, setActive] = useState("dashboard");
  const ActivePanel = PANELS.find((p) => p.id === active).component;

  return (
    <div style={sh.app}>
      <style>{`
        @keyframes pulse     { 0%,100%{opacity:1} 50%{opacity:.35} }
        @keyframes typingDot { 0%,60%,100%{transform:translateY(0);opacity:.4} 30%{transform:translateY(-6px);opacity:1} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }
      `}</style>

      {/* SIDEBAR */}
      <div style={sh.sidebar}>
        <div style={sh.logo}>
          <div style={sh.logoBadge}>SE</div>
          <div>
            <div style={sh.logoTitle}>Smart Campus</div>
            <div style={sh.logoSub}>SEMO Agent System</div>
          </div>
        </div>

        {PANELS.map((panel) => (
          <div key={panel.id}
            style={sh.navItem(active === panel.id)}
            onClick={() => setActive(panel.id)}
            onMouseEnter={(e) => { if (active !== panel.id) e.currentTarget.style.background = "#fff0f1"; }}
            onMouseLeave={(e) => { if (active !== panel.id) e.currentTarget.style.background = "transparent"; }}
          >
            <span>{panel.icon}</span>
            <span style={{ flex:1 }}>{panel.label}</span>
            {panel.alert
              ? <span style={{ width:8, height:8, borderRadius:"50%", background:"#dc2626", flexShrink:0, animation:"pulse 1.5s infinite" }} />
              : <span style={{ width:8, height:8, borderRadius:"50%", background:"#22c55e", flexShrink:0 }} />
            }
          </div>
        ))}

        <div style={{ marginTop:"auto" }}>
          <div style={{ padding:"12px 20px", borderTop:"1px solid #f0ede6", fontSize:10, color:"#bbb", lineHeight:1.7 }}>
            <div style={{ fontWeight:700, color:"#aaa", marginBottom:2 }}>Built by</div>
            <div style={{ color:"#C41230", fontWeight:700, fontSize:11 }}>Toufique Hasan</div>
            <div>SEMO CS Department</div>
          </div>
          <div style={sh.liveBar}>
            <span style={sh.liveDot} />
            Live · Updated now
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={sh.main}>
        <div style={sh.alert}>
          <span style={{ fontWeight:700 }}>⚠ Active Alerts:</span>&nbsp;
          Lot C 92% full &nbsp;·&nbsp; Route 2 +4 min late &nbsp;·&nbsp; High energy in Dempster Hall
        </div>
        <ActivePanel setActive={setActive} />
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
//  DASHBOARD STYLES
// ═══════════════════════════════════════════════════════════════
const d = {
  hero:       { background:"linear-gradient(135deg,#C41230 0%,#8B0A21 55%,#4a0410 100%)", borderRadius:16, padding:"40px 44px", display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20, position:"relative", overflow:"hidden" },
  heroLeft:   { flex:1 },
  seLabel:    { fontSize:11, color:"rgba(255,255,255,0.65)", letterSpacing:"0.14em", fontWeight:700, marginBottom:12, textTransform:"uppercase" },
  heroTitle:  { fontSize:42, fontWeight:900, color:"#fff", lineHeight:1.1, marginBottom:14, letterSpacing:"-0.02em" },
  heroSub:    { fontSize:14, color:"rgba(255,255,255,0.72)", marginBottom:22, lineHeight:1.7 },
  heroBadges: { display:"flex", gap:8, flexWrap:"wrap" },
  badge:      { background:"rgba(255,255,255,0.12)", color:"#fff", fontSize:11, padding:"6px 13px", borderRadius:20, border:"1px solid rgba(255,255,255,0.2)", fontWeight:600 },
  heroRight:  { flexShrink:0, marginLeft:48 },
  clockBox:   { background:"rgba(0,0,0,0.2)", borderRadius:16, padding:"22px 30px", border:"1px solid rgba(255,255,255,0.15)", textAlign:"center", minWidth:200 },
  clockTime:  { fontSize:34, fontWeight:800, color:"#fff", fontVariantNumeric:"tabular-nums", letterSpacing:"0.03em" },
  clockDate:  { fontSize:12, color:"rgba(255,255,255,0.75)", marginTop:7 },
  clockYear:  { fontSize:11, color:"rgba(255,255,255,0.45)", marginTop:2 },
  clockSub:   { fontSize:11, color:"rgba(255,255,255,0.55)", marginTop:4 },
  statsRow:   { display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:10, marginBottom:24 },
  statCard:   { background:"#fff", border:"1px solid #ede9e0", borderRadius:12, padding:"16px 12px", textAlign:"center" },
  agentGrid:  { display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:14, marginBottom:22 },
  agentCard:  { background:"#fff", border:"1px solid #ede9e0", borderRadius:14, padding:"20px 18px", cursor:"pointer", position:"relative" },
  footer:     { background:"#fff", border:"1px solid #ede9e0", borderRadius:14, padding:"22px 28px", marginTop:20, display:"flex", justifyContent:"space-between", alignItems:"center" },
  footerLeft: { display:"flex", alignItems:"center", gap:12 },
  footerBadge:{ width:38, height:38, background:"#C41230", borderRadius:9, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:800, fontSize:14 },
  footerTitle:{ fontSize:14, fontWeight:700, color:"#1a1a18" },
  footerSub:  { fontSize:11, color:"#aaa", marginTop:2 },
  footerRight:{ textAlign:"right" },
  footerBuilt:{ fontSize:11, color:"#aaa" },
  footerName: { fontSize:16, fontWeight:800, color:"#C41230", marginTop:2 },
  footerStack:{ fontSize:11, color:"#bbb", marginTop:3 },
};


// ═══════════════════════════════════════════════════════════════
//  SHARED STYLES
// ═══════════════════════════════════════════════════════════════
const sh = {
  app:         { display:"flex", minHeight:"100vh", fontFamily:"'Inter',system-ui,sans-serif", background:"#f8f8f6", color:"#1a1a18" },
  sidebar:     { width:220, background:"#fff", borderRight:"1px solid #e8e6e0", display:"flex", flexDirection:"column", padding:"20px 0", position:"fixed", top:0, left:0, bottom:0 },
  logo:        { display:"flex", alignItems:"center", gap:10, padding:"0 20px 20px", borderBottom:"1px solid #f0ede6", marginBottom:12 },
  logoBadge:   { width:34, height:34, background:"#C41230", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:700, fontSize:13 },
  logoTitle:   { fontSize:13, fontWeight:700, color:"#1a1a18" },
  logoSub:     { fontSize:11, color:"#999" },
  navItem:     (on) => ({ display:"flex", alignItems:"center", gap:10, padding:"10px 20px", cursor:"pointer", background:on?"#fff4f5":"transparent", borderLeft:on?"3px solid #C41230":"3px solid transparent", color:on?"#C41230":"#555", fontSize:13, fontWeight:on?700:400, userSelect:"none", transition:"background 0.15s" }),
  liveBar:     { padding:"12px 20px", fontSize:11, color:"#aaa", display:"flex", alignItems:"center", gap:6 },
  liveDot:     { display:"inline-block", width:7, height:7, borderRadius:"50%", background:"#22c55e" },
  main:        { marginLeft:220, padding:"24px 28px", flex:1 },
  alert:       { background:"#fff4f5", border:"1px solid #fecdd3", borderRadius:10, padding:"10px 16px", fontSize:13, color:"#9f1239", marginBottom:24, display:"flex", alignItems:"center", gap:4 },
  pageHeader:  { marginBottom:20 },
  pageTitle:   { fontSize:22, fontWeight:700, color:"#1a1a18" },
  pageSub:     { fontSize:13, color:"#888", marginTop:3 },
  metricsRow:  { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:20 },
  metricCard:  { background:"#fff", border:"1px solid #ede9e0", borderRadius:12, padding:"14px 16px" },
  metricLabel: { fontSize:11, color:"#888", textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:4 },
  metricValue: { fontSize:26, fontWeight:700 },
  metricSub:   { fontSize:11, color:"#aaa", marginTop:3 },
  grid2:       { display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:20 },
  card:        { background:"#fff", border:"1px solid #ede9e0", borderRadius:12, padding:"16px 18px" },
  cardTitle:   { fontSize:13, fontWeight:700, color:"#1a1a18", marginBottom:14 },
  barRow:      { display:"flex", alignItems:"center", gap:10, marginBottom:10 },
  barLabel:    { fontSize:12, color:"#666", width:90, flexShrink:0 },
  barTrack:    { flex:1, height:8, background:"#f0ede6", borderRadius:4, overflow:"hidden" },
  barVal:      { fontSize:12, color:"#888", width:70, textAlign:"right", flexShrink:0 },
  chatBox:     { background:"#fff", border:"1px solid #ede9e0", borderRadius:12, display:"flex", flexDirection:"column", height:400 },
  chatHeader:  { padding:"12px 16px", borderBottom:"1px solid #f0ede6", fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:8 },
  poweredBy:   { fontSize:11, color:"#aaa", fontWeight:400 },
  chatMessages:{ flex:1, overflowY:"auto", padding:"14px 16px", display:"flex", flexDirection:"column", gap:10 },
  userBubble:  { alignSelf:"flex-end", background:"#C41230", color:"#fff", padding:"8px 12px", borderRadius:"12px 12px 4px 12px", fontSize:13, maxWidth:"75%", lineHeight:1.5 },
  aiBubble:    { alignSelf:"flex-start", background:"#f8f8f6", color:"#1a1a18", padding:"8px 12px", borderRadius:"12px 12px 12px 4px", fontSize:13, maxWidth:"80%", lineHeight:1.6, border:"1px solid #ede9e0", whiteSpace:"pre-wrap" },
  quickRow:    { display:"flex", gap:6, flexWrap:"wrap", padding:"6px 12px 8px" },
  quickBtn:    { fontSize:11, padding:"4px 10px", borderRadius:20, border:"1px solid #e0ddd6", background:"#fff", cursor:"pointer", color:"#555", fontFamily:"inherit" },
  inputRow:    { display:"flex", gap:8, padding:"10px 12px", borderTop:"1px solid #f0ede6" },
  input:       { flex:1, border:"1px solid #e0ddd6", borderRadius:8, padding:"8px 12px", fontSize:13, outline:"none", fontFamily:"inherit", background:"#fafaf8" },
  sendBtn:     { background:"#C41230", color:"#fff", border:"none", borderRadius:8, padding:"8px 18px", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" },
};