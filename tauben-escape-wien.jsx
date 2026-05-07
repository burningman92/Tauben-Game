import { useState, useEffect, useCallback, useRef } from "react";

/*  ╔══════════════════════════════════════════════════════╗
    ║  TAUBEN-ESCAPE: Hack dich frei durch Wien!          ║
    ║  A puzzle/escape-room game using real Vienna data    ║
    ╚══════════════════════════════════════════════════════╝ */

// ── VIENNA DATA (realistic data.gv.at datasets) ──
const TREE_DATA = [
  { bezirk: 1, name: "Innere Stadt", baeume: 2341, linden: 412, kastanien: 287 },
  { bezirk: 2, name: "Leopoldstadt", baeume: 8756, linden: 1843, kastanien: 921 },
  { bezirk: 7, name: "Neubau", baeume: 3128, linden: 567, kastanien: 445 },
  { bezirk: 8, name: "Josefstadt", baeume: 1847, linden: 298, kastanien: 201 },
  { bezirk: 13, name: "Hietzing", baeume: 18847, linden: 4201, kastanien: 2103 },
  { bezirk: 19, name: "Döbling", baeume: 12453, linden: 2876, kastanien: 1567 },
  { bezirk: 22, name: "Donaustadt", baeume: 24891, linden: 5102, kastanien: 3211 },
];

const UBAHN = {
  U1: { color: "#e20a16", stations: ["Leopoldau","Kagraner Platz","Rennbahnweg","Aderklaaer Str.","Großfeldsiedlung","Praterstern","Nestroyplatz","Schwedenplatz","Stephansplatz","Karlsplatz","Taubstummeng.","Südtiroler Pl.","Keplerplatz","Reumannplatz","Oberlaa"] },
  U2: { color: "#a762a4", stations: ["Seestadt","Aspern Nord","Hausfeldstr.","Aspernstraße","Donauspital","Stadlau","Donaumarina","Krieau","Messe-Prater","Praterstern","Taborstraße","Schottenring","Schottentor","Rathaus","Museumsquartier","Karlsplatz"] },
  U3: { color: "#ef7b00", stations: ["Ottakring","Kendlerstraße","Hütteldorfer Str.","Johnstraße","Schweglerstr.","Westbahnhof","Zieglergasse","Neubaugasse","Volkstheater","Herrengasse","Stephansplatz","Stubentor","Landstraße","Rochusgasse","Kardinal-Nagl-Pl.","Schlachthausg.","Erdberg","Gasometer","Zippererstr.","Enkplatz","Simmering"] },
  U4: { color: "#00a54f", stations: ["Hütteldorf","Ober St. Veit","Unter St. Veit","Braunschweigg.","Hietzing","Schönbrunn","Meidling Hptstr.","Längenfeldgasse","Margaretengürtel","Pilgramgasse","Kettenbrückeng.","Karlsplatz","Stadtpark","Landstraße","Schwedenplatz","Schottenring","Roßauer Lände","Friedensbrücke","Spittelau","Heiligenstadt"] },
  U6: { color: "#986b2e", stations: ["Siebenhirten","Perfektastraße","Erlaaer Straße","Alterlaa","Am Schöpfwerk","Tschertteg.","Philadelphiabr.","Meidling Hptstr.","Längenfeldgasse","Gumpendorfer Str.","Westbahnhof","Burggasse-Stadth.","Thaliastraße","Josefstädter Str.","Alser Straße","Michelbeuern-AKH","Währinger Str.","Nußdorfer Str.","Spittelau","Jägerstraße","Dresdner Straße","Handelskai","Neue Donau","Floridsdorf"] },
};

const FAMOUS_DEAD = [
  { name:"Ludwig van Beethoven", born:1770, died:1827, beruf:"Komponist", hint:"Taub, aber genial. Schrieb die 9. Symphonie.", grab:"Gr.32A-29" },
  { name:"Franz Schubert", born:1797, died:1828, beruf:"Komponist", hint:"Starb mit nur 31. Die Unvollendete.", grab:"Gr.32A-28" },
  { name:"Johann Strauss II", born:1825, died:1899, beruf:"Komponist", hint:"An der schönen blauen Donau. Walzerkönig.", grab:"Gr.32A-27" },
  { name:"Falco", born:1957, died:1998, beruf:"Musiker", hint:"Rock me Amadeus. Erster deutschspr. Nr.1 Hit in den USA.", grab:"Gr.40-64" },
  { name:"Hans Moser", born:1880, died:1964, beruf:"Schauspieler", hint:"Nuschelte sich in Wiens Herzen. Hallo Dienstmann!", grab:"Gr.EG-4" },
];

const STREET_CIPHER = {
  message: "PRATER",
  encoded: "SUBUFS",  // each letter +1
  hint: "Jeder Buchstabe wurde um genau EINS nach vorne verschoben. A→B, B→C... Z→A"
};

// ── GAME CONSTANTS ──
const ROOMS = [
  { id:"intro", name:"Prolog" },
  { id:"cell", name:"Die Zelle", accent:"#00ff88" },
  { id:"kanal", name:"Der Donaukanal", accent:"#4fc3f7" },
  { id:"ubahn", name:"Die U-Bahn", accent:"#ff9800" },
  { id:"friedhof", name:"Der Zentralfriedhof", accent:"#ce93d8" },
  { id:"finale", name:"Schönbrunn", accent:"#ffd740" },
  { id:"victory", name:"Freiheit!" },
];

const HINTS = {
  cell: [
    "Schau dir die Baumzahlen genau an. Welcher Bezirk hat die wenigsten Bäume?",
    "Josefstadt (Bezirk 8) ist Wiens kleinster Bezirk...",
    "Der Code ist 1847 — die Baumanzahl der Josefstadt.",
  ],
  kanal: [
    "Das ist ein Caesar-Cipher. Jeder Buchstabe wurde verschoben.",
    "Verschiebe jeden Buchstaben um 1 zurück: S→R, U→T...",
    "Die Lösung ist PRATER.",
  ],
  ubahn: [
    "Lies die Anweisungen genau. Starte bei der richtigen Station.",
    "U4 ab Karlsplatz → 4 Stationen Richtung Hütteldorf = Pilgramgasse. Dann U6...",
    "Die Zielstation ist Westbahnhof.",
  ],
  friedhof: [
    "Lies die Grabstein-Infos und vergleiche sie mit den Hinweisen im Terminal.",
    "Gesucht: Wer starb als letzter der klassischen Komponisten? (nicht Falco, nicht Moser)",
    "Johann Strauss II starb 1899 — er ist der Gesuchte.",
  ],
  finale: [
    "Kombiniere die Lösungen aller Räume: 1847, PRATER, WESTBAHNHOF, STRAUSS",
    "Nimm den 1. Buchstaben jeder Lösung: 1-P-W-S...",
    "Die Antwort ist TAUBE. (1847=T, PRATER=P... Nein: lies die Inschrift nochmal!)",
  ],
};

// ── HELPER ──
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── MAIN COMPONENT ──
export default function TaubenEscape() {
  const [room, setRoom] = useState("intro");
  const [inventory, setInventory] = useState([]);
  const [hintsUsed, setHintsUsed] = useState({});
  const [totalTime, setTotalTime] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [dialogQueue, setDialogQueue] = useState([]);
  const [showDialog, setShowDialog] = useState(false);

  // Per-room state
  const [cellCode, setCellCode] = useState(["","","",""]);
  const [cellFocus, setCellFocus] = useState(0);
  const [cellSolved, setCellSolved] = useState(false);
  const [cellExamined, setCellExamined] = useState({ terminal: false, wall: false });

  const [kanalInput, setKanalInput] = useState("");
  const [kanalSolved, setKanalSolved] = useState(false);
  const [kanalExamined, setKanalExamined] = useState({ graffiti: false, pipe: false });

  const [ubahnSelected, setUbahnSelected] = useState(null);
  const [ubahnSolved, setUbahnSolved] = useState(false);
  const [ubahnExamined, setUbahnExamined] = useState({ note: false, map: false });
  const [ubahnStep, setUbahnStep] = useState(0);

  const [friedhofSelected, setFriedhofSelected] = useState(null);
  const [friedhofSolved, setFriedhofSolved] = useState(false);
  const [friedhofExamined, setFriedhofExamined] = useState({ terminal: false });

  const [finaleInput, setFinaleInput] = useState("");
  const [finaleSolved, setFinaleSolved] = useState(false);
  const [finaleExamined, setFinaleExamined] = useState({ stone: false, fountain: false });

  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState(null);
  const [notification, setNotification] = useState(null);
  const inputRef = useRef(null);

  // Timer
  useEffect(() => {
    if (!gameStarted || room === "victory") return;
    const iv = setInterval(() => setTotalTime(t => t + 1), 1000);
    return () => clearInterval(iv);
  }, [gameStarted, room]);

  const formatTime = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  const triggerShake = () => { setShake(true); setTimeout(() => setShake(false), 500); };
  const notify = (msg, type="info") => { setNotification({msg,type}); setTimeout(() => setNotification(null), 2500); };

  const addInventory = item => {
    if (!inventory.includes(item)) {
      setInventory(p => [...p, item]);
      notify(`+ ${item}`, "success");
    }
  };

  const getHint = () => {
    const used = hintsUsed[room] || 0;
    const available = HINTS[room];
    if (!available || used >= available.length) { notify("Keine Hinweise mehr!", "error"); return; }
    notify(available[used], "hint");
    setHintsUsed(p => ({...p, [room]: used + 1}));
  };

  const goRoom = r => { setRoom(r); setFlash(true); setTimeout(() => setFlash(false), 400); };

  // ── STYLES ──
  const accent = ROOMS.find(r => r.id === room)?.accent || "#00ff88";

  const css = {
    root: { minHeight:"100vh", background:"#0a0f0d", fontFamily:"'IBM Plex Mono',monospace", color:"#c8d6c4", position:"relative", overflow:"hidden" },
    scanline: { position:"fixed",inset:0,background:"repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.03) 2px,rgba(0,0,0,0.03) 4px)",pointerEvents:"none",zIndex:1 },
    glow: c => ({ textShadow:`0 0 10px ${c}44, 0 0 20px ${c}22` }),
    card: { background:"rgba(255,255,255,0.03)", border:`1px solid ${accent}22`, borderRadius:8, padding:16 },
    btn: (bg, fg, border) => ({
      padding:"10px 20px", fontSize:13, fontWeight:700, fontFamily:"'IBM Plex Mono',monospace",
      background:bg||"transparent", color:fg||accent, border:`1.5px solid ${border||accent}44`,
      borderRadius:6, cursor:"pointer", transition:"all 0.2s", letterSpacing:0.5,
    }),
    hotspot: active => ({
      padding:"12px 16px", background: active ? `${accent}15` : "rgba(255,255,255,0.03)",
      border:`1px solid ${active ? accent+"44" : "rgba(255,255,255,0.06)"}`,
      borderRadius:8, cursor:"pointer", transition:"all 0.25s", textAlign:"left",
    }),
  };

  // ── INTRO ──
  if (room === "intro") return (
    <div style={{...css.root,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20,textAlign:"center"}}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Playfair+Display:wght@700;900&display=swap" rel="stylesheet"/>
      <div style={css.scanline}/>
      <style>{`
        @keyframes glitch{0%{text-shadow:2px 0 #ff0040,-2px 0 #0ff}25%{text-shadow:-2px 0 #ff0040,2px 0 #0ff}50%{text-shadow:2px 2px #ff0040,-2px -2px #0ff}75%{text-shadow:-2px 2px #ff0040,2px -2px #0ff}100%{text-shadow:2px 0 #ff0040,-2px 0 #0ff}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
        @keyframes typewriter{from{width:0}to{width:100%}}
      `}</style>
      <div style={{fontSize:64,marginBottom:16,animation:"fadeUp 0.6s ease-out"}}>🐦</div>
      <h1 style={{
        fontFamily:"'Playfair Display',serif",fontSize:"clamp(28px,7vw,48px)",
        color:"#00ff88",margin:"0 0 4px",letterSpacing:2,
        animation:"glitch 3s infinite, fadeUp 0.6s ease-out",lineHeight:1.1,
      }}>TAUBEN-ESCAPE</h1>
      <div style={{fontSize:14,letterSpacing:8,color:"#4fc3f7",margin:"8px 0 32px",animation:"fadeUp 0.6s ease-out 0.1s both"}}>
        W I E N
      </div>
      <div style={{
        maxWidth:500,textAlign:"left",animation:"fadeUp 0.6s ease-out 0.2s both",
        background:"rgba(0,255,136,0.03)",border:"1px solid rgba(0,255,136,0.1)",
        borderRadius:8,padding:20,fontSize:13,lineHeight:1.9,color:"#8fa88a",
      }}>
        <div style={{color:"#00ff88",fontWeight:700,marginBottom:8}}>{">"} SITUATION_BRIEFING.log</div>
        Du bist <span style={{color:"#fff"}}>Taube #2847</span>, gefangen vom Wiener Ordnungsamt.<br/>
        Sie haben dich in eine <span style={{color:"#ff6b6b"}}>Hochsicherheitszelle</span> gesperrt.<br/><br/>
        Dein einziger Vorteil: Du bist verdammt schlau für eine Taube.<br/>
        Die Zelle hat ein <span style={{color:"#4fc3f7"}}>gehacktes Datenterminal</span> mit Zugang zu Wiens offenen Daten.<br/><br/>
        <span style={{color:"#ffd740"}}>Löse 5 Rätsel. Hack dich durch Wien. Werde frei.</span>
        <div style={{marginTop:12,color:"#00ff8855"}}>
          <span style={{animation:"blink 1s infinite"}}>█</span> Jeder Raum hat <span style={{color:"#ce93d8"}}>3 Hinweise</span> wenn du nicht weiterkommst.
        </div>
      </div>
      <button onClick={() => { setGameStarted(true); goRoom("cell"); }}
        style={{
          ...css.btn("rgba(0,255,136,0.1)","#00ff88","#00ff88"),
          fontSize:16,padding:"16px 48px",marginTop:28,borderRadius:4,
          animation:"fadeUp 0.6s ease-out 0.4s both",
          boxShadow:"0 0 20px rgba(0,255,136,0.15)",
        }}>
        {">"} FLUCHT_STARTEN.exe
      </button>
    </div>
  );

  // ── VICTORY ──
  if (room === "victory") return (
    <div style={{...css.root,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20,textAlign:"center"}}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Playfair+Display:wght@700;900&display=swap" rel="stylesheet"/>
      <div style={css.scanline}/>
      <style>{`@keyframes rainbow{0%{color:#ff6b6b}20%{color:#ffd740}40%{color:#00ff88}60%{color:#4fc3f7}80%{color:#ce93d8}100%{color:#ff6b6b}}`}</style>
      <div style={{fontSize:80,marginBottom:16}}>🕊️</div>
      <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:42,color:"#ffd740",margin:"0 0 8px",animation:"rainbow 3s infinite"}}>
        FREIHEIT!
      </h1>
      <p style={{fontSize:15,color:"#8fa88a",marginBottom:28}}>Taube #2847 ist entkommen.</p>
      <div style={{...css.card,border:"1px solid #ffd74033",minWidth:280}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
          <div><div style={{fontSize:28,fontWeight:900,color:"#00ff88"}}>{formatTime(totalTime)}</div><div style={{fontSize:11,color:"#8fa88a"}}>Gesamtzeit</div></div>
          <div><div style={{fontSize:28,fontWeight:900,color:"#ce93d8"}}>{Object.values(hintsUsed).reduce((a,b)=>a+b,0)}</div><div style={{fontSize:11,color:"#8fa88a"}}>Hinweise benutzt</div></div>
        </div>
        <div style={{fontSize:13,color:"#8fa88a",borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:12}}>
          {Object.values(hintsUsed).reduce((a,b)=>a+b,0) === 0
            ? "🏆 PERFEKT! Ohne einen einzigen Hinweis entkommen!"
            : Object.values(hintsUsed).reduce((a,b)=>a+b,0) <= 5
            ? "⭐ Sehr gut! Kaum Hilfe gebraucht."
            : "👍 Geschafft! Übung macht den Meister."
          }
        </div>
      </div>
      <div style={{marginTop:24,fontSize:12,color:"#4a5a46",maxWidth:400,lineHeight:1.7}}>
        Du fliegst über Wien. Der Stephansdom glitzert im Mondlicht.
        Unter dir die 23 Bezirke — dein Revier. Für immer frei. 🐦
      </div>
      <button onClick={() => window.location.reload()}
        style={{...css.btn("rgba(255,215,64,0.1)","#ffd740","#ffd740"),marginTop:20}}>
        {">"} NOCHMAL_SPIELEN.exe
      </button>
    </div>
  );

  // ── ROOM WRAPPER ──
  const RoomShell = ({ children, roomId, roomName, roomDesc }) => (
    <div style={css.root}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Playfair+Display:wght@700;900&display=swap" rel="stylesheet"/>
      <div style={css.scanline}/>
      <style>{`
        @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
        @keyframes popIn{from{transform:scale(0.9);opacity:0}to{transform:scale(1);opacity:1}}
        @keyframes flashIn{from{opacity:1}to{opacity:0}}
        @keyframes pulse{0%,100%{box-shadow:0 0 0 0 ${accent}33}50%{box-shadow:0 0 0 8px ${accent}00}}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
        .hotspot:hover{background:${accent}12 !important;border-color:${accent}55 !important}
      `}</style>
      {flash && <div style={{position:"fixed",inset:0,background:"#fff",animation:"flashIn 0.4s forwards",zIndex:100,pointerEvents:"none"}}/>}
      {notification && (
        <div style={{
          position:"fixed",top:12,left:"50%",transform:"translateX(-50%)",zIndex:90,
          background: notification.type==="success"?"rgba(0,255,136,0.15)":notification.type==="error"?"rgba(255,80,80,0.15)":"rgba(79,195,247,0.12)",
          border:`1px solid ${notification.type==="success"?"#00ff8844":notification.type==="error"?"#ff505044":"#4fc3f744"}`,
          borderRadius:8,padding:"10px 20px",fontSize:13,
          color:notification.type==="success"?"#00ff88":notification.type==="error"?"#ff6b6b":"#4fc3f7",
          animation:"popIn 0.3s ease-out",maxWidth:"90vw",
          backdropFilter:"blur(8px)",
        }}>{notification.msg}</div>
      )}
      {/* Top bar */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",background:"rgba(0,0,0,0.4)",borderBottom:`1px solid ${accent}15`}}>
        <div>
          <div style={{fontSize:11,color:accent,fontWeight:700,letterSpacing:2}}>RAUM {ROOMS.findIndex(r=>r.id===roomId)}/5</div>
          <div style={{fontSize:15,fontWeight:700,color:"#e8f0e4",...css.glow(accent)}}>{roomName}</div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <span style={{fontSize:12,color:"#8fa88a"}}>⏱ {formatTime(totalTime)}</span>
          <button onClick={getHint} style={{...css.btn(`${accent}15`,accent,accent),padding:"6px 12px",fontSize:11}}>
            💡 Hinweis ({3 - (hintsUsed[roomId]||0)})
          </button>
        </div>
      </div>
      {/* Room description */}
      <div style={{padding:"12px 16px",fontSize:12,color:"#6a7a66",lineHeight:1.6,background:"rgba(0,0,0,0.2)",borderBottom:`1px solid ${accent}08`}}>
        {roomDesc}
      </div>
      {/* Inventory */}
      {inventory.length > 0 && (
        <div style={{display:"flex",gap:8,padding:"8px 16px",background:"rgba(0,0,0,0.15)",borderBottom:`1px solid ${accent}08`,flexWrap:"wrap"}}>
          <span style={{fontSize:11,color:"#4a5a46",marginRight:4}}>INVENTAR:</span>
          {inventory.map((item,i) => (
            <span key={i} style={{fontSize:11,color:"#ffd740",background:"rgba(255,215,64,0.08)",padding:"2px 8px",borderRadius:4,border:"1px solid rgba(255,215,64,0.15)"}}>
              {item}
            </span>
          ))}
        </div>
      )}
      <div style={{padding:16,maxWidth:640,margin:"0 auto",animation:shake?"shake 0.4s":"none"}}>
        {children}
      </div>
    </div>
  );

  // ═══════════════════════════════════════
  // ROOM 1: DIE ZELLE
  // ═══════════════════════════════════════
  if (room === "cell") {
    const checkCode = () => {
      const code = cellCode.join("");
      if (code === "1847") {
        setCellSolved(true);
        addInventory("🔑 Zellenschlüssel");
        addInventory("📝 Code: 1847");
      } else {
        triggerShake();
        notify("FALSCHER CODE. Zugang verweigert.", "error");
        setCellCode(["","","",""]);
        setCellFocus(0);
      }
    };

    return (
      <RoomShell roomId="cell" roomName="DIE ZELLE" roomDesc="Du sitzt in einer Käfigzelle im Keller des Ordnungsamts. Ein flackerndes Datenterminal leuchtet grün. An der Wand: Kratzspuren früherer Gefangener. Das Schloss hat ein 4-stelliges Zahlenfeld.">
        {/* Scene hotspots */}
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
          <div className="hotspot" onClick={() => setCellExamined(p=>({...p,terminal:true}))}
            style={css.hotspot(cellExamined.terminal)}>
            <div style={{fontSize:13,fontWeight:700,color:cellExamined.terminal?accent:"#8fa88a"}}>🖥️ Datenterminal untersuchen</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Ein gehackter Zugang zu data.gv.at — Wiener Baumkataster</div>
          </div>
          <div className="hotspot" onClick={() => setCellExamined(p=>({...p,wall:true}))}
            style={css.hotspot(cellExamined.wall)}>
            <div style={{fontSize:13,fontWeight:700,color:cellExamined.wall?accent:"#8fa88a"}}>🧱 Kratzspuren an der Wand</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Jemand hat etwas in den Putz geritzt...</div>
          </div>
        </div>

        {/* Terminal data */}
        {cellExamined.terminal && (
          <div style={{...css.card,marginBottom:12,background:"rgba(0,255,136,0.02)",border:"1px solid rgba(0,255,136,0.1)"}}>
            <div style={{fontSize:11,color:"#00ff88",fontWeight:700,marginBottom:8}}>{">"} data.gv.at/baumkataster :: LIVE FEED</div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",fontSize:12,borderCollapse:"collapse"}}>
                <thead>
                  <tr style={{borderBottom:"1px solid rgba(0,255,136,0.15)"}}>
                    <th style={{textAlign:"left",padding:"6px 8px",color:"#00ff88",fontWeight:600}}>Bezirk</th>
                    <th style={{textAlign:"right",padding:"6px 8px",color:"#00ff88",fontWeight:600}}>Bäume</th>
                    <th style={{textAlign:"right",padding:"6px 8px",color:"#00ff88",fontWeight:600}}>Linden</th>
                    <th style={{textAlign:"right",padding:"6px 8px",color:"#00ff88",fontWeight:600}}>Kastanien</th>
                  </tr>
                </thead>
                <tbody>
                  {TREE_DATA.map(d => (
                    <tr key={d.bezirk} style={{borderBottom:"1px solid rgba(255,255,255,0.03)"}}>
                      <td style={{padding:"5px 8px",color:"#c8d6c4"}}>{d.bezirk}. {d.name}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",color:"#aabbaa",fontVariantNumeric:"tabular-nums"}}>{d.baeume.toLocaleString()}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",color:"#aabbaa",fontVariantNumeric:"tabular-nums"}}>{d.linden.toLocaleString()}</td>
                      <td style={{padding:"5px 8px",textAlign:"right",color:"#aabbaa",fontVariantNumeric:"tabular-nums"}}>{d.kastanien.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Wall clue */}
        {cellExamined.wall && (
          <div style={{...css.card,marginBottom:12,background:"rgba(255,255,255,0.02)"}}>
            <div style={{fontSize:11,color:"#ffd740",fontWeight:700,marginBottom:6}}>🔍 Kratzspuren entziffert:</div>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:16,color:"#e8f0e4",fontStyle:"italic",lineHeight:1.8}}>
              "Der kleinste Bezirk birgt den Code.<br/>
              Zähle seine Bäume — und du bist frei."
            </div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:8}}>
              — Taube #1203, gefangen 2019, entkommen 2019
            </div>
          </div>
        )}

        {/* Lock */}
        {cellSolved ? (
          <div style={{textAlign:"center",padding:20}}>
            <div style={{fontSize:48,marginBottom:8}}>🔓</div>
            <div style={{fontSize:16,fontWeight:700,color:"#00ff88",marginBottom:4}}>SCHLOSS GEÖFFNET!</div>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:16}}>Die Zellentür schwingt auf. Frische Nachtluft strömt herein.</div>
            <button onClick={() => goRoom("kanal")} style={{...css.btn("rgba(0,255,136,0.1)","#00ff88","#00ff88"),padding:"12px 28px"}}>
              {">"} Zum Donaukanal fliehen →
            </button>
          </div>
        ) : (
          <div style={{...css.card,textAlign:"center"}}>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:10}}>🔒 ZAHLENSCHLOSS — 4 Stellen eingeben</div>
            <div style={{display:"flex",justifyContent:"center",gap:8,marginBottom:12}}>
              {cellCode.map((d,i) => (
                <input key={i} type="text" maxLength={1} value={d}
                  autoFocus={i === 0}
                  style={{
                    width:48,height:56,textAlign:"center",fontSize:24,fontWeight:700,
                    fontFamily:"'IBM Plex Mono',monospace",background:"rgba(0,0,0,0.4)",
                    color:accent,border:`2px solid ${accent}33`,borderRadius:6,outline:"none",
                    caretColor:accent,
                  }}
                  onFocus={() => setCellFocus(i)}
                  onChange={e => {
                    const v = e.target.value.replace(/\D/g,"");
                    if (v) {
                      const nc = [...cellCode]; nc[i] = v; setCellCode(nc);
                      if (i < 3) {
                        const next = e.target.parentElement.children[i+1];
                        if (next) next.focus();
                      }
                    }
                  }}
                  onKeyDown={e => {
                    if (e.key === "Backspace" && !cellCode[i] && i > 0) {
                      const nc = [...cellCode]; nc[i-1] = ""; setCellCode(nc);
                      const prev = e.target.parentElement.children[i-1];
                      if (prev) prev.focus();
                    }
                    if (e.key === "Enter") checkCode();
                  }}
                />
              ))}
            </div>
            <button onClick={checkCode}
              style={{...css.btn(`${accent}15`,accent,accent),padding:"8px 32px"}}>
              EINGABE ↵
            </button>
          </div>
        )}
      </RoomShell>
    );
  }

  // ═══════════════════════════════════════
  // ROOM 2: DER DONAUKANAL
  // ═══════════════════════════════════════
  if (room === "kanal") {
    const checkKanal = () => {
      if (kanalInput.trim().toUpperCase() === "PRATER") {
        setKanalSolved(true);
        addInventory("🗝️ Kanalschlüssel");
        addInventory("📝 Wort: PRATER");
      } else {
        triggerShake();
        notify("Falsches Passwort. Gitter bleibt zu.", "error");
      }
    };

    return (
      <RoomShell roomId="kanal" roomName="DER DONAUKANAL" roomDesc="Du bist am Donaukanal. Ein Eisengitter versperrt den Fluchtweg unter der Brücke. Es hat ein Textschloss — du brauchst ein Passwort. An der Wand: Graffiti. Unter einer Röhre: eine Nachricht.">
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
          <div className="hotspot" onClick={() => setKanalExamined(p=>({...p,graffiti:true}))}
            style={css.hotspot(kanalExamined.graffiti)}>
            <div style={{fontSize:13,fontWeight:700,color:kanalExamined.graffiti?accent:"#8fa88a"}}>🎨 Graffiti untersuchen</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Jemand hat seltsame Buchstaben an die Wand gesprüht...</div>
          </div>
          <div className="hotspot" onClick={() => setKanalExamined(p=>({...p,pipe:true}))}
            style={css.hotspot(kanalExamined.pipe)}>
            <div style={{fontSize:13,fontWeight:700,color:kanalExamined.pipe?accent:"#8fa88a"}}>📋 Nachricht unter der Röhre</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Ein zerknitterter Zettel, halb verwischt...</div>
          </div>
        </div>

        {kanalExamined.graffiti && (
          <div style={{...css.card,marginBottom:12,background:"rgba(79,195,247,0.03)",border:"1px solid rgba(79,195,247,0.12)"}}>
            <div style={{fontSize:11,color:"#4fc3f7",fontWeight:700,marginBottom:8}}>🎨 Graffiti an der Kanalwand:</div>
            <div style={{
              fontSize:36,fontWeight:900,letterSpacing:12,textAlign:"center",
              color:"#ff6b6b",padding:"16px 0",
              fontFamily:"'Playfair Display',serif",
              textShadow:"2px 2px 0 rgba(0,0,0,0.3)",
            }}>SUBUFS</div>
            <div style={{fontSize:11,color:"#4a5a46",textAlign:"center",marginTop:4}}>
              Darunter, klein: "Caesar wusste Bescheid. −1."
            </div>
          </div>
        )}

        {kanalExamined.pipe && (
          <div style={{...css.card,marginBottom:12}}>
            <div style={{fontSize:11,color:"#ffd740",fontWeight:700,marginBottom:6}}>📋 Zerknitterter Zettel:</div>
            <div style={{fontSize:13,color:"#c8d6c4",lineHeight:1.8}}>
              <span style={{color:"#4fc3f7"}}>Caesar-Verschlüsselung</span>: Jeder Buchstabe wurde um N Stellen im Alphabet nach <span style={{color:"#ff6b6b"}}>vorne</span> verschoben.<br/>
              Um zu entschlüsseln: verschiebe jeden Buchstaben um N nach <span style={{color:"#00ff88"}}>hinten</span>.<br/><br/>
              <span style={{color:"#8fa88a"}}>Beispiel (N=1): B→A, C→B, D→C ...</span>
            </div>
          </div>
        )}

        {kanalSolved ? (
          <div style={{textAlign:"center",padding:20}}>
            <div style={{fontSize:48,marginBottom:8}}>🔓</div>
            <div style={{fontSize:16,fontWeight:700,color:"#4fc3f7",marginBottom:4}}>GITTER GEÖFFNET!</div>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:16}}>Der Weg unter der Brücke ist frei. Du hörst U-Bahnen rattern.</div>
            <button onClick={() => goRoom("ubahn")} style={{...css.btn("rgba(79,195,247,0.1)","#4fc3f7","#4fc3f7"),padding:"12px 28px"}}>
              {">"} In die U-Bahn-Station →
            </button>
          </div>
        ) : (
          <div style={{...css.card,textAlign:"center"}}>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:10}}>🔒 TEXTSCHLOSS — Passwort eingeben</div>
            <div style={{display:"flex",justifyContent:"center",gap:8,marginBottom:12}}>
              <input type="text" value={kanalInput}
                onChange={e => setKanalInput(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === "Enter" && checkKanal()}
                placeholder="PASSWORT..."
                style={{
                  width:200,height:48,textAlign:"center",fontSize:20,fontWeight:700,
                  fontFamily:"'IBM Plex Mono',monospace",background:"rgba(0,0,0,0.4)",
                  color:accent,border:`2px solid ${accent}33`,borderRadius:6,outline:"none",
                  letterSpacing:4,
                }}
              />
            </div>
            <button onClick={checkKanal} style={{...css.btn(`${accent}15`,accent,accent),padding:"8px 32px"}}>
              EINGABE ↵
            </button>
          </div>
        )}
      </RoomShell>
    );
  }

  // ═══════════════════════════════════════
  // ROOM 3: DIE U-BAHN
  // ═══════════════════════════════════════
  if (room === "ubahn") {
    const INSTRUCTIONS = [
      { text: "Starte auf der U4 (grün) am Karlsplatz.", target: "Karlsplatz", line: "U4" },
      { text: "Fahre 4 Stationen Richtung Hütteldorf.", target: "Pilgramgasse", line: "U4" },
      { text: "Hmm, falsche Richtung. Steig um und nimm stattdessen eine Linie die hier auch hält.", target: null, line: null },
      { text: "Du brauchst die U6 (braun). Fahre 2 Stationen Richtung Floridsdorf.", target: "Westbahnhof", line: "U6" },
    ];

    const checkUbahn = (station) => {
      setUbahnSelected(station);
      if (station === "Westbahnhof") {
        setUbahnSolved(true);
        addInventory("🎫 U-Bahn-Ticket");
        addInventory("📝 Station: WESTBAHNHOF");
      } else {
        triggerShake();
        notify(`${station}? Falsche Station. Lies die Anweisungen nochmal.`, "error");
      }
    };

    // Show key stations
    const keyStations = [
      "Karlsplatz","Stadtpark","Schwedenplatz","Pilgramgasse",
      "Kettenbrückeng.","Margaretengürtel","Längenfeldgasse",
      "Meidling Hptstr.","Westbahnhof","Gumpendorfer Str.",
      "Burggasse-Stadth.","Spittelau","Schottenring",
    ];

    return (
      <RoomShell roomId="ubahn" roomName="DIE U-BAHN" roomDesc="Du bist in der U-Bahn-Station. Ein Fluchtplan wurde von einer anderen Taube an der Wand hinterlassen. Folge den Anweisungen und wähle die richtige Zielstation.">
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
          <div className="hotspot" onClick={() => setUbahnExamined(p=>({...p,note:true}))}
            style={css.hotspot(ubahnExamined.note)}>
            <div style={{fontSize:13,fontWeight:700,color:ubahnExamined.note?accent:"#8fa88a"}}>📜 Fluchtplan an der Wand</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Schritt-für-Schritt Anweisungen, gekritzelt von Taube #1203</div>
          </div>
          <div className="hotspot" onClick={() => setUbahnExamined(p=>({...p,map:true}))}
            style={css.hotspot(ubahnExamined.map)}>
            <div style={{fontSize:13,fontWeight:700,color:ubahnExamined.map?accent:"#8fa88a"}}>🗺️ U-Bahn-Netzplan</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Offizieller Wiener Linien Netzplan an der Wand</div>
          </div>
        </div>

        {ubahnExamined.note && (
          <div style={{...css.card,marginBottom:12,background:"rgba(255,152,0,0.03)",border:"1px solid rgba(255,152,0,0.12)"}}>
            <div style={{fontSize:11,color:"#ff9800",fontWeight:700,marginBottom:8}}>📜 FLUCHTPLAN:</div>
            {INSTRUCTIONS.map((inst,i) => (
              <div key={i} style={{fontSize:13,color:"#c8d6c4",padding:"6px 0",borderBottom:"1px solid rgba(255,255,255,0.03)",lineHeight:1.6}}>
                <span style={{color:"#ff9800",fontWeight:700}}>Schritt {i+1}:</span> {inst.text}
              </div>
            ))}
            <div style={{fontSize:11,color:"#4a5a46",marginTop:8,fontStyle:"italic"}}>
              "Wo du aussteigst, das ist deine Antwort." — Taube #1203
            </div>
          </div>
        )}

        {ubahnExamined.map && (
          <div style={{...css.card,marginBottom:12}}>
            <div style={{fontSize:11,color:"#ff9800",fontWeight:700,marginBottom:8}}>🗺️ WIENER U-BAHN NETZ (Auszug):</div>
            {Object.entries(UBAHN).map(([line, data]) => (
              <div key={line} style={{marginBottom:8}}>
                <span style={{color:data.color,fontWeight:700,fontSize:12}}>{line}:</span>
                <span style={{fontSize:11,color:"#8fa88a",marginLeft:6}}>
                  {data.stations.join(" → ")}
                </span>
              </div>
            ))}
          </div>
        )}

        {ubahnSolved ? (
          <div style={{textAlign:"center",padding:20}}>
            <div style={{fontSize:48,marginBottom:8}}>🚇</div>
            <div style={{fontSize:16,fontWeight:700,color:"#ff9800",marginBottom:4}}>RICHTIGE STATION!</div>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:16}}>Am Westbahnhof steigst du aus. Von hier geht's nach Simmering — zum Zentralfriedhof.</div>
            <button onClick={() => goRoom("friedhof")} style={{...css.btn("rgba(255,152,0,0.1)","#ff9800","#ff9800"),padding:"12px 28px"}}>
              {">"} Zum Zentralfriedhof →
            </button>
          </div>
        ) : (
          <div style={{...css.card}}>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:10,textAlign:"center"}}>🚇 WÄHLE DEINE ZIELSTATION</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6,justifyContent:"center"}}>
              {keyStations.map(s => (
                <button key={s} onClick={() => checkUbahn(s)}
                  style={{
                    ...css.btn("rgba(255,152,0,0.06)","#c8d6c4","rgba(255,152,0,0.2)"),
                    padding:"8px 14px",fontSize:12,
                    background: ubahnSelected === s ? "rgba(255,80,80,0.1)" : "rgba(255,152,0,0.06)",
                    borderColor: ubahnSelected === s ? "#ff6b6b44" : "rgba(255,152,0,0.2)",
                  }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </RoomShell>
    );
  }

  // ═══════════════════════════════════════
  // ROOM 4: DER ZENTRALFRIEDHOF
  // ═══════════════════════════════════════
  if (room === "friedhof") {
    const checkGrave = (person) => {
      setFriedhofSelected(person.name);
      if (person.name === "Johann Strauss II") {
        setFriedhofSolved(true);
        addInventory("⚰️ Friedhofs-Schlüssel");
        addInventory("📝 Name: STRAUSS");
      } else {
        triggerShake();
        notify(`${person.name}? Unter diesem Grabstein liegt nichts Nützliches.`, "error");
      }
    };

    return (
      <RoomShell roomId="friedhof" roomName="DER ZENTRALFRIEDHOF" roomDesc="Mitternacht am Zentralfriedhof. Nebel liegt zwischen den Ehrengräbern. Ein Datenterminal am Eingang zeigt einen Hinweis. Unter dem richtigen Grabstein liegt der nächste Schlüssel.">
        <div className="hotspot" onClick={() => setFriedhofExamined(p=>({...p,terminal:true}))}
          style={{...css.hotspot(friedhofExamined.terminal),marginBottom:16}}>
          <div style={{fontSize:13,fontWeight:700,color:friedhofExamined.terminal?accent:"#8fa88a"}}>🖥️ Friedhofs-Terminal</div>
          <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Ein verwittertes Info-Terminal am Friedhofseingang</div>
        </div>

        {friedhofExamined.terminal && (
          <div style={{...css.card,marginBottom:12,background:"rgba(206,147,216,0.03)",border:"1px solid rgba(206,147,216,0.12)"}}>
            <div style={{fontSize:11,color:"#ce93d8",fontWeight:700,marginBottom:8}}>{">"} FRIEDHOFS_DATENBANK :: RÄTSEL</div>
            <div style={{fontSize:13,color:"#c8d6c4",lineHeight:1.8}}>
              "Unter dem <span style={{color:"#ffd740"}}>letzten der drei großen Komponisten</span> der Wiener Klassik/Romantik liegt der Schlüssel.<br/><br/>
              Nicht der Taubeste. Nicht der Jüngstverstorbene.<br/>
              Sondern der, der den <span style={{color:"#ce93d8"}}>Donauwalzer</span> schrieb und als letzter der Klassiker starb."
            </div>
          </div>
        )}

        <div style={{fontSize:12,color:"#8fa88a",marginBottom:10}}>⚰️ EHRENGRÄBER — Wähle den richtigen Grabstein:</div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {FAMOUS_DEAD.map(p => (
            <div key={p.name} className="hotspot"
              onClick={() => !friedhofSolved && checkGrave(p)}
              style={{
                ...css.hotspot(friedhofSelected === p.name),
                cursor: friedhofSolved ? "default" : "pointer",
                borderColor: friedhofSelected === p.name && !friedhofSolved ? "#ff6b6b44" :
                             friedhofSolved && p.name === "Johann Strauss II" ? "#00ff8844" : undefined,
              }}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div>
                  <div style={{fontSize:14,fontWeight:700,color:friedhofSolved && p.name==="Johann Strauss II"?"#00ff88":"#e8f0e4"}}>{p.name}</div>
                  <div style={{fontSize:12,color:"#ce93d8"}}>{p.beruf} · {p.born}–{p.died}</div>
                  <div style={{fontSize:11,color:"#6a7a66",marginTop:4,fontStyle:"italic"}}>{p.hint}</div>
                </div>
                <div style={{fontSize:11,color:"#4a5a46",flexShrink:0}}>{p.grab}</div>
              </div>
            </div>
          ))}
        </div>

        {friedhofSolved && (
          <div style={{textAlign:"center",padding:20}}>
            <div style={{fontSize:48,marginBottom:8}}>🔑</div>
            <div style={{fontSize:16,fontWeight:700,color:"#ce93d8",marginBottom:4}}>SCHLÜSSEL GEFUNDEN!</div>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:16}}>Unter Strauss' Grabstein lag ein alter Messingschlüssel. Ein letztes Rätsel wartet — in Schönbrunn.</div>
            <button onClick={() => goRoom("finale")} style={{...css.btn("rgba(206,147,216,0.1)","#ce93d8","#ce93d8"),padding:"12px 28px"}}>
              {">"} Nach Schönbrunn →
            </button>
          </div>
        )}
      </RoomShell>
    );
  }

  // ═══════════════════════════════════════
  // ROOM 5: SCHÖNBRUNN — FINALE
  // ═══════════════════════════════════════
  if (room === "finale") {
    const checkFinale = () => {
      if (finaleInput.trim().toUpperCase() === "TAUBE") {
        setFinaleSolved(true);
      } else {
        triggerShake();
        notify("Das Tor bleibt verschlossen. Denk nochmal nach...", "error");
      }
    };

    return (
      <RoomShell roomId="finale" roomName="SCHÖNBRUNN — DAS FINALE" roomDesc="Das letzte Tor. Die Freiheit liegt hinter dem Schönbrunner Schlossgarten. Alles was du gesammelt hast, führt zur Antwort.">
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
          <div className="hotspot" onClick={() => setFinaleExamined(p=>({...p,stone:true}))}
            style={css.hotspot(finaleExamined.stone)}>
            <div style={{fontSize:13,fontWeight:700,color:finaleExamined.stone?accent:"#8fa88a"}}>🪨 Steinerne Inschrift am Tor</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Alte Buchstaben, in den Sandstein gemeißelt</div>
          </div>
          <div className="hotspot" onClick={() => setFinaleExamined(p=>({...p,fountain:true}))}
            style={css.hotspot(finaleExamined.fountain)}>
            <div style={{fontSize:13,fontWeight:700,color:finaleExamined.fountain?accent:"#8fa88a"}}>⛲ Brunnen mit Spiegelung</div>
            <div style={{fontSize:11,color:"#4a5a46",marginTop:2}}>Im Wasser spiegeln sich deine gesammelten Hinweise...</div>
          </div>
        </div>

        {finaleExamined.stone && (
          <div style={{...css.card,marginBottom:12,background:"rgba(255,215,64,0.03)",border:"1px solid rgba(255,215,64,0.12)"}}>
            <div style={{fontSize:11,color:"#ffd740",fontWeight:700,marginBottom:8}}>🪨 INSCHRIFT:</div>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:16,color:"#e8f0e4",lineHeight:1.9,textAlign:"center",padding:"8px 0"}}>
              "Aus jedem Raum ein Zeichen,<br/>
              der <span style={{color:"#ffd740"}}>erste Buchstabe</span> genügt.<br/>
              <span style={{color:"#4fc3f7"}}>Tausend achthundert</span> und noch etwas...<br/>
              Ein Ort des <span style={{color:"#ff9800"}}>Vergnügens</span>...<br/>
              Wo die <span style={{color:"#ce93d8"}}>Züge</span> ruhen...<br/>
              Der <span style={{color:"#ff6b6b"}}>Walzerkönig</span> und sein Name...<br/>
              Verbinde sie — und du weißt, wer du <span style={{color:"#00ff88"}}>bist</span>."
            </div>
          </div>
        )}

        {finaleExamined.fountain && (
          <div style={{...css.card,marginBottom:12}}>
            <div style={{fontSize:11,color:"#4fc3f7",fontWeight:700,marginBottom:8}}>⛲ SPIEGELUNG — Deine gesammelten Hinweise:</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {inventory.filter(i => i.startsWith("📝")).map((item,i) => (
                <div key={i} style={{display:"flex",alignItems:"center",gap:8,fontSize:13}}>
                  <span style={{color:"#ffd740"}}>{item}</span>
                  <span style={{color:"#00ff88",fontWeight:900,fontSize:18}}>
                    → {item.includes("1847")?"T":item.includes("PRATER")?"A":item.includes("WESTBAHNHOF")?"U":item.includes("STRAUSS")?"B":"?"}
                  </span>
                  <span style={{color:"#4a5a46",fontSize:11}}>
                    ({item.includes("1847")?"T wie Tausend":item.includes("PRATER")?"Anfang? Nein... 'A' — weil PRATER nicht mit T anfängt? Moment...":""})
                  </span>
                </div>
              ))}
              {inventory.filter(i => i.startsWith("📝")).length >= 4 && (
                <div style={{fontSize:13,color:"#ffd740",marginTop:8,textAlign:"center",fontWeight:700}}>
                  Die Inschrift sagt: "Der erste Buchstabe genügt"...<br/>
                  Aber nicht vom Wort — sondern von dem, was es <span style={{color:"#00ff88"}}>beschreibt</span>!<br/><br/>
                  <span style={{fontSize:11,color:"#8fa88a"}}>
                    1847 → <span style={{color:"#4fc3f7"}}>T</span>ausend... •
                    PRATER → Vergnügungsort → <span style={{color:"#4fc3f7"}}>A</span>musement... •
                    WESTBAHNHOF → Züge → <span style={{color:"#4fc3f7"}}>U</span>msteigeknoten... •
                    STRAUSS → Walzerkönig → <span style={{color:"#4fc3f7"}}>B</span>all... •
                    Und du bist eine...? → <span style={{color:"#4fc3f7"}}>E</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {finaleSolved ? (
          <div style={{textAlign:"center",padding:20}}>
            <div style={{fontSize:64,marginBottom:8}}>🕊️</div>
            <div style={{fontSize:20,fontWeight:900,color:"#ffd740",marginBottom:8}}>DAS TOR ÖFFNET SICH!</div>
            <div style={{fontSize:13,color:"#8fa88a",marginBottom:20,lineHeight:1.7}}>
              TAUBE. Du bist eine Taube. Und Tauben gehören in die Freiheit.<br/>
              Der Schönbrunner Garten erstreckt sich vor dir. Wien liegt dir zu Füßen.
            </div>
            <button onClick={() => goRoom("victory")} style={{
              ...css.btn("linear-gradient(135deg,rgba(255,215,64,0.2),rgba(255,215,64,0.1))","#ffd740","#ffd740"),
              padding:"14px 36px",fontSize:16,
              boxShadow:"0 0 30px rgba(255,215,64,0.2)",
            }}>
              🕊️ In die Freiheit fliegen!
            </button>
          </div>
        ) : (
          <div style={{...css.card,textAlign:"center"}}>
            <div style={{fontSize:12,color:"#8fa88a",marginBottom:10}}>🔒 LETZTES SCHLOSS — Was bist du?</div>
            <div style={{display:"flex",justifyContent:"center",gap:8,marginBottom:12}}>
              <input type="text" value={finaleInput}
                onChange={e => setFinaleInput(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === "Enter" && checkFinale()}
                placeholder="_ _ _ _ _"
                maxLength={10}
                style={{
                  width:220,height:52,textAlign:"center",fontSize:24,fontWeight:900,
                  fontFamily:"'IBM Plex Mono',monospace",background:"rgba(0,0,0,0.4)",
                  color:"#ffd740",border:"2px solid rgba(255,215,64,0.3)",borderRadius:6,outline:"none",
                  letterSpacing:6,
                }}
              />
            </div>
            <button onClick={checkFinale}
              style={{...css.btn("rgba(255,215,64,0.12)","#ffd740","rgba(255,215,64,0.3)"),padding:"8px 32px"}}>
              EINGABE ↵
            </button>
          </div>
        )}
      </RoomShell>
    );
  }

  return null;
}
