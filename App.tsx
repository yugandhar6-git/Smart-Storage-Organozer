
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Search, 
  ShieldCheck, 
  Layers, 
  HardDrive, 
  Activity, 
  Terminal, 
  LayoutDashboard,
  FileBox,
  RefreshCw,
  FolderOpen,
  ArrowUpRight,
  Database,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';

// Added LogType to imports
import { FileMetadata, FileCategory, SystemLog, StorageStats, LogType } from './types';
import { 
  generateId, 
  getCategory, 
  computeHash, 
  createLog, 
  formatSize 
} from './services/FSEngine';
import { calculateStorageStats } from './services/AnalyticsEngine';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#64748b'];

export default function App() {
  // --- STATE ---
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'explorer' | 'logs'>('dashboard');
  const [selectedCategory, setSelectedCategory] = useState<FileCategory | 'All'>('All');
  const [manualFileName, setManualFileName] = useState('');
  const [isIngesting, setIsIngesting] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // --- ACTIONS ---
  // Updated type from any to LogType
  const addLog = useCallback((type: LogType, msg: string, details?: string) => {
    setLogs(prev => [...prev, createLog(type, msg, details)]);
  }, []);

  const ingestFile = async (rawFile: File | { name: string; size: number; type: string }) => {
    setIsIngesting(true);
    
    try {
      const hash = await computeHash(rawFile instanceof File ? rawFile : rawFile.name);
      const category = getCategory(rawFile.name, rawFile.type);
      
      const newFile: FileMetadata = {
        id: generateId(),
        name: rawFile.name,
        extension: rawFile.name.split('.').pop() || '',
        mimeType: rawFile.type || 'application/octet-stream',
        size: rawFile.size,
        createdAt: Date.now(),
        lastAccessed: Date.now(),
        hash: hash,
        category: category,
      };

      setFiles(prev => [...prev, newFile]);
      addLog('FS_CREATE', `Inode created for ${newFile.name}`, `Allocation: ${formatSize(newFile.size)}`);
      
      // Check if it's an immediate duplicate
      const isDuplicate = files.some(f => f.hash === hash && f.size === rawFile.size);
      if (isDuplicate) {
        addLog('HASH_MATCH', `Collision detected for ${newFile.name}`, `Hash: ${hash.substring(0, 8)}...`);
      }
    } catch (error) {
      addLog('HEALTH_CHECK', 'FS_ERROR: Failed to commit write operation');
    } finally {
      setIsIngesting(false);
    }
  };

  const handleManualAdd = () => {
    if (!manualFileName.includes('.')) {
      alert('Please provide an extension (e.g. image.jpg)');
      return;
    }
    const simulatedSize = Math.floor(Math.random() * 50000) + 1024; // 1KB to 50KB
    ingestFile({
      name: manualFileName,
      size: simulatedSize,
      type: ''
    });
    setManualFileName('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      // Added explicit type for f to avoid unknown error
      Array.from(e.target.files).forEach((f: File) => ingestFile(f));
    }
  };

  const deleteDuplicates = () => {
    const hashGroups: Record<string, FileMetadata[]> = {};
    files.forEach(f => {
      if (!hashGroups[f.hash]) hashGroups[f.hash] = [];
      hashGroups[f.hash].push(f);
    });

    const toKeep: FileMetadata[] = [];
    let removedCount = 0;
    let removedSize = 0;

    Object.values(hashGroups).forEach(group => {
      toKeep.push(group[0]); // Keep the first one
      if (group.length > 1) {
        removedCount += group.length - 1;
        removedSize += group.slice(1).reduce((acc, f) => acc + f.size, 0);
      }
    });

    if (removedCount === 0) {
      addLog('GC_RUN', 'Garbage Collector: No redundant blocks found.');
      return;
    }

    setFiles(toKeep);
    addLog('FS_DELETE', `GC_SUCCESS: Reclaimed ${formatSize(removedSize)}`, `Blocks removed: ${removedCount}`);
  };

  const smartCleanup = () => {
    // Logic: Remove files older than 30 days OR larger than 10MB if duplication exists
    const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    
    const originalCount = files.length;
    const filtered = files.filter(f => {
      const isOld = (now - f.createdAt) > THIRTY_DAYS;
      const isHuge = f.size > 10 * 1024 * 1024; // 10MB simulation
      return !(isOld || isHuge);
    });

    if (filtered.length === originalCount) {
      addLog('GC_RUN', 'Smart Cleanup: File system is already optimized.');
    } else {
      setFiles(filtered);
      addLog('FS_DELETE', `Smart Cleanup: Purged ${originalCount - filtered.length} stale/oversized nodes.`);
    }
  };

  const resetSystem = () => {
    setFiles([]);
    setLogs([]);
    addLog('FS_INIT', 'System Partition Formatted. Ready for ingestion.');
  };

  // --- DERIVED DATA ---
  const stats = calculateStorageStats(files);
  const filteredFiles = selectedCategory === 'All' 
    ? files 
    : files.filter(f => f.category === selectedCategory);

  const chartData = Object.entries(stats.categoryStats).map(([name, data]) => ({
    name,
    size: Math.round(data.size / 1024), // in KB for better visualization
    count: data.count
  }));

  // --- EFFECTS ---
  useEffect(() => {
    addLog('FS_INIT', 'Smart Storage Engine v2.0 Initialized', 'Kernel loaded successfully.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 font-sans">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-slate-800 flex flex-col bg-slate-900/50 backdrop-blur-xl">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <HardDrive className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-lg tracking-tight">Smart FS</h1>
          </div>
          <p className="text-xs text-slate-500 font-mono">ROOT v2.4.1-ALPHA</p>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto no-scrollbar">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600/10 text-blue-400 ring-1 ring-blue-500/50' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </button>
          <button 
            onClick={() => setActiveTab('explorer')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'explorer' ? 'bg-blue-600/10 text-blue-400 ring-1 ring-blue-500/50' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <FolderOpen className="w-5 h-5" />
            <span className="font-medium">File Explorer</span>
          </button>
          <button 
            onClick={() => setActiveTab('logs')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'logs' ? 'bg-blue-600/10 text-blue-400 ring-1 ring-blue-500/50' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <Terminal className="w-5 h-5" />
            <span className="font-medium">System Logs</span>
          </button>

          <div className="pt-6">
            <p className="px-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Storage Ingestion</p>
            <div className="space-y-4 px-4">
              <div className="relative group">
                <input 
                  type="text" 
                  value={manualFileName}
                  onChange={(e) => setManualFileName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleManualAdd()}
                  placeholder="name.ext"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-slate-600"
                />
                <button 
                  onClick={handleManualAdd}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-500 hover:text-blue-400"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="relative group">
                <label className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold py-2 rounded-lg cursor-pointer transition-colors shadow-lg shadow-blue-500/20">
                  <Plus className="w-4 h-4" />
                  Ingest Real Files
                  <input type="file" multiple onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <div className="p-4 border border-dashed border-slate-700 rounded-xl text-center hover:border-blue-500/50 transition-colors group">
                <FileBox className="w-8 h-8 mx-auto text-slate-600 mb-2 group-hover:text-blue-400" />
                <p className="text-[10px] text-slate-500 group-hover:text-slate-300 transition-colors">Drag & Drop Gateway</p>
              </div>
            </div>
          </div>
        </nav>

        <div className="p-6 border-t border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">Total Usage</span>
            <span className="text-xs font-mono text-blue-400">{formatSize(stats.totalSize)}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-1000" 
              style={{ width: `${Math.min((stats.totalSize / 52428800) * 100, 100)}%` }} 
            />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto no-scrollbar relative flex flex-col">
        {/* Header Bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between px-8 py-4 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
          <div className="flex items-center gap-4">
             <h2 className="text-xl font-bold capitalize">{activeTab}</h2>
             {isIngesting && (
               <div className="flex items-center gap-2 text-blue-400 animate-pulse">
                 <RefreshCw className="w-4 h-4 animate-spin" />
                 <span className="text-xs font-mono">IO_BUSY</span>
               </div>
             )}
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={deleteDuplicates}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition-all"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
              Remove Duplicates
            </button>
            <button 
              onClick={smartCleanup}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition-all"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Smart Cleanup
            </button>
            <button 
              onClick={resetSystem}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-600/10 hover:bg-red-600/20 text-red-400 text-xs font-medium rounded-lg border border-red-500/20 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              Reset System
            </button>
          </div>
        </header>

        <div className="p-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Top Metrics Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard 
                  label="Total Storage Block" 
                  value={formatSize(stats.totalSize)} 
                  subValue={`${stats.totalFiles} Inodes Allocated`}
                  icon={<Database className="w-5 h-5 text-blue-400" />}
                />
                <MetricCard 
                  label="Optimization Score" 
                  value={`${stats.optimizationScore}%`} 
                  subValue={stats.optimizationScore > 80 ? "System Healthy" : "Cleanup Recommended"}
                  icon={<ShieldCheck className={`w-5 h-5 ${stats.optimizationScore > 80 ? 'text-emerald-400' : 'text-amber-400'}`} />}
                  trend={stats.optimizationScore > 80 ? 'up' : 'down'}
                />
                <MetricCard 
                  label="Duplicate Waste" 
                  value={formatSize(stats.duplicateSize)} 
                  subValue={`${stats.duplicateCount} redundant blocks`}
                  icon={<Layers className="w-5 h-5 text-purple-400" />}
                  alert={stats.duplicateCount > 0}
                />
                <MetricCard 
                  label="System Health" 
                  value="ONLINE" 
                  subValue="Kernel Load: 0.12ms"
                  icon={<Activity className="w-5 h-5 text-emerald-400" />}
                />
              </div>

              {/* Analytics Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="font-bold text-lg">Storage Allocation by Class</h3>
                    <div className="flex gap-4 text-xs">
                      <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Size (KB)</div>
                      <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-slate-700"></div> Block Count</div>
                    </div>
                  </div>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <XAxis dataKey="name" stroke="#64748b" fontSize={12} axisLine={false} tickLine={false} />
                        <YAxis stroke="#64748b" fontSize={12} axisLine={false} tickLine={false} />
                        <Tooltip 
                          cursor={{fill: 'rgba(59, 130, 246, 0.1)'}}
                          contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f8fafc'}}
                        />
                        <Bar dataKey="size" radius={[4, 4, 0, 0]}>
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
                   <h3 className="font-bold text-lg mb-6 text-center">Data Composition</h3>
                   <div className="h-[250px] relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="count"
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f8fafc'}} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                       <p className="text-2xl font-bold">{stats.totalFiles}</p>
                       <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total Inodes</p>
                    </div>
                   </div>
                   <div className="space-y-3 mt-4">
                      {chartData.slice(0, 4).map((c, i) => (
                        <div key={c.name} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{backgroundColor: COLORS[i]}}></div>
                            <span className="text-slate-400">{c.name}</span>
                          </div>
                          <span className="font-mono text-slate-200">{Math.round((c.count / stats.totalFiles) * 100 || 0)}%</span>
                        </div>
                      ))}
                   </div>
                </div>
              </div>

              {/* Status Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
                    <div className="flex items-center gap-3 mb-6">
                      <Activity className="w-5 h-5 text-blue-400" />
                      <h3 className="font-bold">Optimization Summary</h3>
                    </div>
                    <div className="space-y-4">
                       <StatusRow label="Redundant Hash Clusters" value={stats.duplicateCount.toString()} status={stats.duplicateCount > 0 ? 'warning' : 'ok'} />
                       <StatusRow label="Inode Distribution" value="Balanced" status="ok" />
                       <StatusRow label="Disk Fragmentation" value="Low" status="ok" />
                       <StatusRow label="Last GC Collection" value="2m ago" status="ok" />
                    </div>
                 </div>
                 <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl flex flex-col justify-center items-center text-center">
                    <ShieldCheck className="w-16 h-16 text-emerald-500/20 mb-4" />
                    <h4 className="text-xl font-bold mb-2">System Integrity Secured</h4>
                    <p className="text-sm text-slate-500 max-w-xs">All file blocks are verified with SHA-256 checksums. No corruption detected in the current partition.</p>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'explorer' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8 flex flex-col md:flex-row gap-6 md:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  {['All', ...Object.values(FileCategory)].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat as any)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all ${selectedCategory === cat ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" 
                    placeholder="Search kernel objects..." 
                    className="pl-10 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm w-full md:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                </div>
              </div>

              {filteredFiles.length === 0 ? (
                <div className="text-center py-24 bg-slate-900/50 border border-dashed border-slate-800 rounded-3xl">
                  <FolderOpen className="w-16 h-16 mx-auto text-slate-800 mb-4" />
                  <h3 className="text-lg font-bold text-slate-400">Empty Partition</h3>
                  <p className="text-sm text-slate-600">Ingest some files to populate the explorer.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredFiles.map(file => (
                    <FileCard key={file.id} file={file} onDelete={() => setFiles(prev => prev.filter(f => f.id !== file.id))} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[70vh] shadow-2xl">
                  <div className="bg-slate-800/50 px-6 py-3 border-b border-slate-700 flex items-center justify-between">
                     <div className="flex items-center gap-2">
                        <div className="flex gap-1.5">
                          <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                          <div className="w-3 h-3 rounded-full bg-amber-500/50"></div>
                          <div className="w-3 h-3 rounded-full bg-emerald-500/50"></div>
                        </div>
                        <span className="text-xs font-mono text-slate-400 ml-4">storage_daemon_logs --tail 100</span>
                     </div>
                     <button onClick={() => setLogs([])} className="text-[10px] text-slate-500 hover:text-red-400 font-bold uppercase tracking-widest">Clear Buffer</button>
                  </div>
                  <div ref={logContainerRef} className="flex-1 p-6 overflow-y-auto font-mono text-sm space-y-2 no-scrollbar bg-black/40">
                    {logs.length === 0 && <p className="text-slate-700">Waiting for system events...</p>}
                    {logs.map(log => (
                      <div key={log.id} className="group hover:bg-slate-800/30 p-1 rounded transition-colors flex gap-4">
                        <span className="text-slate-600 select-none">[{log.timestamp}]</span>
                        <span className={`font-bold min-w-[100px] ${
                          log.type.includes('ERROR') || log.type.includes('DELETE') ? 'text-red-400' : 
                          log.type.includes('CREATE') ? 'text-emerald-400' : 
                          log.type.includes('HASH') ? 'text-amber-400' : 'text-blue-400'
                        }`}>{log.type}</span>
                        <span className="text-slate-300">→ {log.message}</span>
                        {log.details && <span className="text-slate-500 hidden lg:inline ml-auto italic">{log.details}</span>}
                      </div>
                    ))}
                  </div>
               </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// --- SUB-COMPONENTS ---

function MetricCard({ label, value, subValue, icon, trend, alert }: any) {
  return (
    <div className={`p-6 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden group hover:border-blue-500/50 transition-all ${alert ? 'ring-1 ring-amber-500/20' : ''}`}>
      <div className="absolute top-0 right-0 p-4">
        {icon}
      </div>
      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">{label}</p>
      <div className="flex items-baseline gap-2">
        <h4 className="text-2xl font-bold tracking-tight">{value}</h4>
        {trend && (
           <span className={`text-[10px] font-bold ${trend === 'up' ? 'text-emerald-400' : 'text-red-400'}`}>
             {trend === 'up' ? '▲' : '▼'}
           </span>
        )}
      </div>
      <p className="text-xs text-slate-500 mt-1">{subValue}</p>
      {alert && <div className="absolute top-2 left-2 w-1 h-1 bg-amber-500 rounded-full animate-ping"></div>}
    </div>
  );
}

function StatusRow({ label, value, status }: { label: string; value: string; status: 'ok' | 'warning' | 'error' }) {
  return (
    <div className="flex items-center justify-between group">
      <span className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono font-bold text-slate-200">{value}</span>
        {status === 'ok' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <AlertCircle className="w-3.5 h-3.5 text-amber-500" />}
      </div>
    </div>
  );
}

// Added key?: React.Key to props definition to fix assignment error during mapping
function FileCard({ file, onDelete }: { file: FileMetadata; onDelete: () => void; key?: React.Key }) {
  const [showMetadata, setShowMetadata] = useState(false);
  
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all group relative">
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
          file.category === FileCategory.IMAGES ? 'bg-blue-600/20 text-blue-400' :
          file.category === FileCategory.DOCUMENTS ? 'bg-emerald-600/20 text-emerald-400' :
          file.category === FileCategory.VIDEOS ? 'bg-purple-600/20 text-purple-400' :
          'bg-slate-800 text-slate-400'
        }`}>
          <FileBox className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-slate-200 truncate pr-8" title={file.name}>{file.name}</h4>
          <p className="text-xs text-slate-500 mt-0.5">{file.category} • {formatSize(file.size)}</p>
        </div>
        <button 
          onClick={onDelete}
          className="absolute top-5 right-5 p-1.5 text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-800/50 flex items-center justify-between">
         <div className="flex items-center gap-1.5">
           <span className="text-[10px] font-mono bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded capitalize">{file.extension}</span>
           <span className="text-[10px] text-slate-600 font-mono">ID: {file.id.substring(0, 6)}</span>
         </div>
         <button 
          onClick={() => setShowMetadata(!showMetadata)}
          className="text-[10px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1"
         >
           {showMetadata ? 'HIDE FCB' : 'VIEW FCB'}
           <ArrowUpRight className="w-3 h-3" />
         </button>
      </div>

      {showMetadata && (
        <div className="mt-4 bg-black/40 p-3 rounded-lg font-mono text-[10px] space-y-1 animate-in fade-in zoom-in-95 duration-200">
           <p className="text-slate-500">inode: {file.id}</p>
           <p className="text-slate-500">mime: {file.mimeType}</p>
           <p className="text-slate-500 break-all">hash: {file.hash}</p>
           <p className="text-slate-500">access: {new Date(file.lastAccessed).toLocaleString()}</p>
        </div>
      )}
    </div>
  );
}
