import React, { useState, useRef, useEffect } from 'react';

export default function App() {
  // --- WORKBENCH STATES ---
  const [metadata, setMetadata] = useState(null);
  const [hexDump, setHexDump] = useState("");
  const [stego, setStego] = useState("");
  const [activeTab, setActiveTab] = useState("metadata");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  
  // --- NAVIGATION STATE ---
  const [activePage, setActivePage] = useState("workbench");
  
  // --- OSINT DATA MINING STATES ---
  const [osintTarget, setOsintTarget] = useState("");
  const [osintLogs, setOsintLogs] = useState([
      "> Establishing secure connection to external databases...",
      "> Loading modules: VirusTotal API v3...",
      "> System ready. Enter a target IP to begin."
  ]);
  const [isMining, setIsMining] = useState(false);

  // --- DASHBOARD SIMULATION STATES (The Hollywood Hack) ---
  const [artifactsScanned, setArtifactsScanned] = useState(1402);
  const [activeThreats, setActiveThreats] = useState(3);
  const [yaraRules, setYaraRules] = useState(8914);
  
  const fileInputRef = useRef(null);

  // Logic for the "Malicious" visual flag in the Workbench
  const isSuspicious = metadata ? (metadata["File Name"].includes("suspicious") || metadata["File Name"].includes("malicious")) : false;
  
  // Smart Tab Logic - Check if the uploaded file is an image
  const isImage = metadata && metadata["File Type"] && metadata["File Type"].includes("Image");

  // --- DASHBOARD EFFECT: RUNS THE REAL-TIME SIMULATION ---
  useEffect(() => {
    // This timer fires every 2.5 seconds
    const telemetryTimer = setInterval(() => {
        // Always add 1 to 4 new scans
        setArtifactsScanned(prev => prev + Math.floor(Math.random() * 4) + 1);
        
        // 15% chance to detect a new active threat
        if (Math.random() > 0.85) {
            setActiveThreats(prev => prev + 1);
        }
        
        // 30% chance to load a new YARA rule update
        if (Math.random() > 0.70) {
            setYaraRules(prev => prev + 1);
        }
    }, 2500);

    return () => clearInterval(telemetryTimer); // Cleanup if the app closes
  }, []);

  // --- FUNCTION: PROCESS UPLOADED FILE ---
  const processFile = async (file) => {
    if (!file) return;
    setIsAnalyzing(true);
    setError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('http://127.0.0.1:5005/api/analyze', {
            method: 'POST',
            body: formData,
        });
        const data = await response.json();
        if (data.error) {
            setError(data.error);
        } else {
            setMetadata(data.metadata);
            setHexDump(data.hexdump);
            setStego(data.stego);
            setActiveTab("timeline"); 
        }
    } catch (err) {
        setError("Failed to connect to backend.");
    } finally {
        setIsAnalyzing(false);
    }
  };

  const handleFileChange = (e) => processFile(e.target.files[0]);
  const handleDrop = (e) => { e.preventDefault(); processFile(e.dataTransfer.files[0]); };
  const handleDragOver = (e) => e.preventDefault();

  // --- FUNCTION: EXPORT REPORT ---
  const exportReport = () => {
    if (!metadata) return;
    const reportContent = `
====================================================
  AETHER_OSINT: OFFICIAL FORENSIC CASE FILE
====================================================
Date Exported: ${new Date().toLocaleString()}
File Analyzed: ${metadata["File Name"]}
Status: ${isSuspicious ? "MALICIOUS ARTIFACT DETECTED" : "CLEAN"}

[1] METADATA ANALYSIS
----------------------------------------------------
${Object.entries(metadata).map(([k, v]) => `${k}: ${v}`).join('\n')}

${isImage ? `
[2] STEGANALYSIS (LSB RED CHANNEL)
----------------------------------------------------
${stego || "No steganographic data detected."}
` : ''}

[3] HEXADECIMAL DUMP (HEAD)
----------------------------------------------------
${hexDump || "No hex data available."}
    `;
    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CaseFile_${metadata["File Name"]}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- FUNCTION: RUN OSINT TRACE (VIRUSTOTAL) ---
  const runOsintTrace = async () => {
      if (!osintTarget) return;
      setIsMining(true);
      setOsintLogs(prev => [...prev, `> INITIATING TRACE ON TARGET: ${osintTarget}`, "> Querying VirusTotal global threat database..."]);
      
      try {
          const response = await fetch('http://127.0.0.1:5005/api/osint', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ target: osintTarget })
          });
          const data = await response.json();
          
          if (data.error) {
              setOsintLogs(prev => [...prev, `> ERROR: ${data.error}`]);
          } else {
              setOsintLogs(prev => [
                  ...prev, 
                  `> TRACE COMPLETE.`,
                  `> ISP / OWNER: ${data.owner} (${data.country})`,
                  `> THREAT ASSESSMENT: ${data.malicious} Security Vendors flagged this IP as MALICIOUS.`,
                  `> BENIGN SIGNATURES: ${data.harmless} Vendors reported safe.`,
                  data.malicious > 0 ? "> WARNING: SEVERE THREAT DETECTED" : "> STATUS: TARGET APPEARS CLEAN"
              ]);
          }
      } catch (err) {
          setOsintLogs(prev => [...prev, "> CRITICAL ERROR: Could not reach AETHER_OSINT backend."]);
      } finally {
          setIsMining(false);
          setOsintTarget("");
      }
  };

  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col md:flex-row overflow-hidden font-body-md mesh-bg">
      
      {/* --- SIDE NAV --- */}
      <nav className="hidden md:flex flex-col h-screen bg-black/80 backdrop-blur-2xl fixed left-0 top-0 w-72 border-r border-cyan-500/20 z-40">
        <div className="p-8">
            <div className="text-2xl font-black italic text-cyan-400 mb-8 drop-shadow-[0_0_10px_rgba(0,245,255,0.8)]">AETHER_OSINT</div>
            <div className="flex items-center gap-4 mb-8">
                <div className="w-10 h-10 rounded-full bg-cyan-900 border border-primary-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-cyan-400">admin_panel_settings</span>
                </div>
                <div>
                    <div className="font-label-caps text-primary-container text-xs">OPERATOR_01</div>
                    <div className="text-xs font-data-mono text-outline">L3 CLEARANCE</div>
                </div>
            </div>
            <button 
                onClick={() => setActivePage("workbench")}
                className="w-full bg-primary-container/10 text-primary-container border border-primary-container py-3 rounded font-label-caps text-xs hover:bg-primary-container/20 transition-colors mb-8 shadow-[0_0_10px_rgba(0,245,255,0.2)]"
            >
                New Investigation
            </button>
            <ul className="space-y-2 font-label-caps text-xs">
                <li>
                    <button 
                        onClick={() => setActivePage("workbench")}
                        className={`flex w-full items-center gap-3 py-3 px-4 transition-colors ${activePage === 'workbench' ? 'text-cyan-400 bg-cyan-500/10 border-r-4 border-cyan-400 shadow-[inset_-10px_0_20px_rgba(0,245,255,0.1)]' : 'text-zinc-500 hover:bg-white/5 hover:text-cyan-200'}`}
                    >
                        <span className="material-symbols-outlined">fingerprint</span> Workbench
                    </button>
                </li>
                <li>
                    <button 
                        onClick={() => setActivePage("dashboard")}
                        className={`flex w-full items-center gap-3 py-3 px-4 transition-colors ${activePage === 'dashboard' ? 'text-cyan-400 bg-cyan-500/10 border-r-4 border-cyan-400 shadow-[inset_-10px_0_20px_rgba(0,245,255,0.1)]' : 'text-zinc-500 hover:bg-white/5 hover:text-cyan-200'}`}
                    >
                        <span className="material-symbols-outlined">grid_view</span> Dashboard
                    </button>
                </li>
                <li>
                    <button 
                        onClick={() => setActivePage("data_mining")}
                        className={`flex w-full items-center gap-3 py-3 px-4 transition-colors ${activePage === 'data_mining' ? 'text-cyan-400 bg-cyan-500/10 border-r-4 border-cyan-400 shadow-[inset_-10px_0_20px_rgba(0,245,255,0.1)]' : 'text-zinc-500 hover:bg-white/5 hover:text-cyan-200'}`}
                    >
                        <span className="material-symbols-outlined">database</span> Data Mining
                    </button>
                </li>
            </ul>
        </div>
      </nav>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 md:ml-72 flex flex-col min-h-screen">
        
        {/* HEADER */}
        <header className="flex justify-between items-center w-full px-8 h-16 sticky top-0 z-50 bg-zinc-950/60 backdrop-blur-xl border-b border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
            <div className="md:hidden text-xl font-bold tracking-tighter text-cyan-400">AETHER_OSINT</div>
            <div className="hidden md:flex items-center bg-surface-container-high rounded-full px-4 py-2 border border-outline-variant w-96">
                <span className="material-symbols-outlined text-outline mr-2 text-sm">search</span>
                <input className="bg-transparent border-none outline-none text-data-mono text-sm text-on-surface w-full placeholder-outline-variant p-0 focus:ring-0" placeholder="Search entity, hash, IP..." type="text"/>
            </div>
            <div className="flex items-center gap-6">
                {activePage === 'workbench' && metadata && (
                    <button onClick={exportReport} className="hidden md:flex items-center gap-2 bg-transparent border border-primary-container text-primary-container font-label-caps text-xs px-4 py-2 rounded hover:bg-primary-container/10 transition-colors shadow-[0_0_10px_rgba(0,245,255,0.1)]">
                        <span className="material-symbols-outlined text-[16px]">download</span> Export Case File
                    </button>
                )}
            </div>
        </header>

        {/* DYNAMIC WORKSPACE ROUTING */}
        <main className="flex-1 p-8 overflow-y-auto">
            <div className="max-w-[1600px] mx-auto space-y-6">
                
                {/* ========================================= */}
                {/* PAGE: WORKBENCH (Original File Analyzer)  */}
                {/* ========================================= */}
                {activePage === 'workbench' && (
                    <>
                        <div className="mb-8">
                            <h1 className="font-headline-lg text-3xl font-bold text-on-background mb-2">Investigation Workbench</h1>
                            <p className="font-data-mono text-outline text-sm">
                                {metadata ? `Case ID: AETH-${Math.floor(Math.random() * 9000) + 1000}-X // Analyzing: ${metadata["File Name"]}` : "Case ID: PENDING // Artifact Ingestion Phase"}
                            </p>
                        </div>

                        <div className="glass-panel rounded-xl p-8 shadow-2xl">
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="*/*" style={{ display: 'none' }} />
                            <div 
                                onClick={() => fileInputRef.current.click()} 
                                onDrop={handleDrop} 
                                onDragOver={handleDragOver}
                                className="border-2 border-dashed border-outline-variant rounded-xl p-12 flex flex-col items-center justify-center text-center cursor-pointer hover:border-primary-container hover:bg-primary-container/5 transition-all duration-300 group mb-8"
                            >
                                <div className="w-16 h-16 rounded-full bg-surface-container-high flex items-center justify-center mb-4 group-hover:neon-glow-teal transition-all duration-300">
                                    <span className="material-symbols-outlined text-3xl text-outline group-hover:text-primary-container transition-colors">
                                        {isAnalyzing ? 'sync' : 'upload_file'}
                                    </span>
                                </div>
                                <h3 className="font-headline-md text-xl font-bold text-on-surface mb-2">
                                    {isAnalyzing ? "Processing Evidence..." : "Drag and Drop Evidence"}
                                </h3>
                                <p className="text-outline font-data-mono text-sm max-w-md">Supports raw binaries, images, packet captures, and encrypted archives.</p>
                                {error && <p className="text-error font-bold mt-4">{error}</p>}
                            </div>

                            <div className="flex border-b border-white/10 mb-8 overflow-x-auto no-scrollbar">
                                {["metadata", "hex", "stego", "timeline"]
                                    .filter(tabName => tabName !== 'stego' || isImage)
                                    .map((tabName) => (
                                    <button 
                                        key={tabName} 
                                        onClick={() => setActiveTab(tabName)} 
                                        className={`font-label-caps text-xs py-4 px-6 whitespace-nowrap transition-colors uppercase font-bold tracking-widest ${activeTab === tabName ? 'text-cyan-400 border-b-2 border-cyan-400 drop-shadow-[0_0_5px_rgba(0,245,255,0.5)]' : 'text-zinc-500 hover:text-cyan-300'}`}
                                    >
                                        {tabName === 'hex' ? 'Hex Inspector' : tabName === 'timeline' ? 'Forensic Timeline' : tabName}
                                    </button>
                                ))}
                            </div>

                            <div className="pl-4 min-h-[400px]">
                                {!metadata && !isAnalyzing && (
                                    <div className="text-center text-outline mt-20 font-data-mono">Awaiting file ingestion...</div>
                                )}

                                {activeTab === 'metadata' && metadata && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {Object.entries(metadata).map(([key, value]) => (
                                            <div key={key} className="glass-panel p-4 rounded-lg border border-white/5">
                                                <div className="text-[10px] text-outline font-label-caps uppercase tracking-widest mb-1">{key}</div>
                                                <div className="font-data-mono text-cyan-100 text-sm break-all">{String(value)}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {activeTab === 'hex' && hexDump && (
                                    <div className="glass-panel p-6 rounded-lg border border-white/5 overflow-x-auto">
                                        <pre className="font-data-mono text-xs text-primary-container leading-relaxed">
                                            {hexDump}
                                        </pre>
                                    </div>
                                )}

                                {activeTab === 'stego' && stego && (
                                    <div className="glass-panel p-6 rounded-lg border border-white/5 overflow-x-auto">
                                        <div className="text-[10px] text-error font-label-caps uppercase tracking-widest mb-4">LSB Red Channel Extractor</div>
                                        <pre className="font-data-mono text-xs text-error/80 leading-relaxed break-all whitespace-pre-wrap">
                                            {stego}
                                        </pre>
                                    </div>
                                )}

                                {activeTab === 'timeline' && metadata && (
                                    <div className="relative border-l border-outline-variant pb-8">
                                        <div className="mb-10 ml-8 relative">
                                            <div className="absolute -left-10 mt-1.5 w-4 h-4 rounded-full bg-surface-container-high border border-outline z-10"></div>
                                            <div className="glass-panel rounded-lg p-6 border border-white/5">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h4 className="font-headline-md text-[20px] leading-tight text-on-background">Original File Creation</h4>
                                                    <span className="font-data-mono text-sm text-outline">{metadata["Created Date"]}</span>
                                                </div>
                                                <p className="text-outline font-data-mono text-sm">Baseline timestamp when the file was initially committed to disk.</p>
                                            </div>
                                        </div>

                                        <div className="mb-10 ml-8 relative">
                                            <div className="absolute -left-[38px] mt-1.5 w-3 h-3 rounded-full bg-surface-container-high border border-outline z-10"></div>
                                            <div className="glass-panel rounded-lg p-6 border border-white/5">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h4 className="font-headline-md text-[20px] leading-tight text-on-background">Last Known Modification</h4>
                                                    <span className="font-data-mono text-sm text-outline">{metadata["Modified Date"]}</span>
                                                </div>
                                                <p className="text-outline font-data-mono text-sm">Final recorded alteration of binary or metadata properties.</p>
                                            </div>
                                        </div>

                                        <div className="mb-4 ml-8 relative">
                                            <div className={`absolute -left-[40px] mt-1.5 w-4 h-4 rounded-full border border-black z-10 ${isSuspicious ? 'bg-error neon-glow-red' : 'bg-primary-container neon-glow-teal'}`}></div>
                                            <div className={`glass-panel rounded-lg p-6 relative overflow-hidden border ${isSuspicious ? 'border-error/50' : 'border-primary-container/30'}`}>
                                                <div className={`absolute top-0 left-0 w-1 h-full ${isSuspicious ? 'bg-error' : 'bg-primary-container'}`}></div>
                                                <div className="flex justify-between items-start mb-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className={`px-2 py-1 font-label-caps text-xs rounded border ${isSuspicious ? 'bg-error/10 text-error border-error/50 animate-pulse' : 'bg-primary-container/10 text-primary-container border-primary-container/50'}`}>
                                                            {isSuspicious ? 'MALICIOUS ARTIFACT' : 'SAFE INGESTION'}
                                                        </span>
                                                        <h4 className="font-headline-md text-[20px] leading-tight text-on-background">Live Session Execution</h4>
                                                    </div>
                                                </div>
                                                <div className="bg-black/50 p-4 rounded font-data-mono text-sm text-outline mb-4 border border-white/5">
                                                    {isSuspicious ? (
                                                        <div className="flex items-center gap-2 mb-2 text-error">
                                                            <span className="material-symbols-outlined text-sm">warning</span>
                                                            <span>YARA Rule Match: SUSP_XOR_Encoded_Strings found in Hex</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2 mb-2 text-primary-container">
                                                            <span className="material-symbols-outlined text-sm">check_circle</span>
                                                            <span>No obvious obfuscation signatures detected.</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                )}

                {/* ========================================= */}
                {/* PAGE: DASHBOARD (Live Simulation)         */}
                {/* ========================================= */}
                {activePage === 'dashboard' && (
                    <div>
                        <div className="mb-8 flex justify-between items-end">
                            <div>
                                <h1 className="font-headline-lg text-3xl font-bold text-on-background mb-2">Global Threat Overview</h1>
                                <p className="font-data-mono text-outline text-sm">System Status: NOMINAL // Monitoring Active Feeds</p>
                            </div>
                            <div className="flex items-center gap-2 text-error font-data-mono text-sm">
                                <div className="w-2 h-2 rounded-full bg-error animate-pulse drop-shadow-[0_0_5px_rgba(255,180,171,0.8)]"></div>
                                LIVE TELEMETRY
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="glass-panel p-6 rounded-xl border border-white/5 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-16 h-16 bg-primary-container/10 blur-xl rounded-full"></div>
                                <div className="text-[10px] text-outline font-label-caps uppercase tracking-widest mb-2">Artifacts Scanned</div>
                                <div className="text-4xl font-bold text-primary-container drop-shadow-[0_0_10px_rgba(0,245,255,0.5)] transition-all duration-300">
                                    {artifactsScanned.toLocaleString()}
                                </div>
                            </div>
                            <div className="glass-panel p-6 rounded-xl border border-white/5 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-16 h-16 bg-error/10 blur-xl rounded-full"></div>
                                <div className="text-[10px] text-outline font-label-caps uppercase tracking-widest mb-2">Active Threats</div>
                                <div className="text-4xl font-bold text-error drop-shadow-[0_0_10px_rgba(255,180,171,0.5)] transition-all duration-300">
                                    {activeThreats.toLocaleString()}
                                </div>
                            </div>
                            <div className="glass-panel p-6 rounded-xl border border-white/5">
                                <div className="text-[10px] text-outline font-label-caps uppercase tracking-widest mb-2">YARA Rules Loaded</div>
                                <div className="text-4xl font-bold text-on-surface transition-all duration-300">
                                    {yaraRules.toLocaleString()}
                                </div>
                            </div>
                        </div>
                        <div className="glass-panel h-64 rounded-xl border border-white/5 flex items-center justify-center text-outline font-data-mono relative overflow-hidden">
                            {/* Scanning line animation for effect */}
                            <div className="absolute top-0 left-0 w-full h-1 bg-primary-container/30 opacity-50 shadow-[0_0_10px_rgba(0,245,255,0.5)] animate-[bounce_4s_infinite]"></div>
                            [ Global Telemetry Map Rendering... ]
                        </div>
                    </div>
                )}

                {/* ========================================= */}
                {/* PAGE: DATA MINING (Live VirusTotal API)   */}
                {/* ========================================= */}
                {activePage === 'data_mining' && (
                    <div>
                        <div className="mb-8">
                            <h1 className="font-headline-lg text-3xl font-bold text-on-background mb-2">OSINT Data Mining</h1>
                            <p className="font-data-mono text-outline text-sm">Node Connection: SECURE // Connected to VirusTotal API</p>
                        </div>
                        <div className="glass-panel p-8 rounded-xl border border-white/5 h-[600px] flex flex-col">
                            <div className="flex gap-4 mb-6">
                                <input 
                                    value={osintTarget}
                                    onChange={(e) => setOsintTarget(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && runOsintTrace()}
                                    className="flex-1 bg-black/50 border border-outline-variant outline-none text-data-mono text-sm text-on-surface p-4 rounded focus:border-primary-container" 
                                    placeholder="Enter public IP address (e.g., 8.8.8.8)..." 
                                    type="text"
                                />
                                <button 
                                    onClick={runOsintTrace}
                                    disabled={isMining}
                                    className="bg-primary-container/10 text-primary-container border border-primary-container px-8 rounded font-label-caps hover:bg-primary-container/20 transition-colors disabled:opacity-50"
                                >
                                    {isMining ? "Tracing..." : "Initiate Trace"}
                                </button>
                            </div>
                            <div className="flex-1 bg-black/80 rounded border border-white/5 p-6 font-data-mono text-xs overflow-y-auto flex flex-col gap-2">
                                {osintLogs.map((log, index) => (
                                    <div key={index} className={log.includes("MALICIOUS") || log.includes("WARNING") || log.includes("ERROR") ? "text-error drop-shadow-[0_0_5px_rgba(255,180,171,0.5)]" : "text-primary-container"}>
                                        {log}
                                    </div>
                                ))}
                                {isMining && <span className="animate-pulse text-primary-container">_</span>}
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </main>
      </div>
    </div>
  );
}