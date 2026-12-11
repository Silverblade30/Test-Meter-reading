import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Users,
  Activity,
  ArrowLeft,
  Trash2,
  Calendar,
  X,
  Plus,
  Edit2,
  Zap,
  ShieldCheck,
  Tag,
  CheckCircle2,
  Circle,
  Sun,
  ArrowDownLeft,
  ArrowUpRight,
  Gauge,
  Filter
} from 'lucide-react';
import { db } from './db';
import { CATEGORIES } from './constants';
import { Consumer, MeterCategory, Reading, ViewState } from './types';
import ConsumerForm from './components/ConsumerForm';
import ReadingForm from './components/ReadingForm';
import ExcelHandler from './components/ExcelHandler';
import { format } from 'date-fns';

// Full Screen View Component for Reading Details
const ReadingDetailView: React.FC<{
  readingId: string;
  onBack: () => void;
  onEdit: () => void;
}> = ({ readingId, onBack, onEdit }) => {
  const [reading, setReading] = useState<(Reading & { consumer?: Consumer }) | null>(null);

  useEffect(() => {
    const r = db.getReadings().find(item => item.id === readingId);
    if (r) {
      const c = db.getConsumers().find(item => item.id === r.consumerId);
      setReading({ ...r, consumer: c });
    }
  }, [readingId]);

  if (!reading) return null;

  const c = reading.consumer;
  const isSolar = Boolean(c?.isSolar || reading.isSolar);
  const mf = parseFloat(c?.mf || '1') || 1;
  const checkMf = parseFloat(c?.checkMeterMf || '1') || 1;
  const hasPhaseParams = Boolean(reading.voltageR || reading.currentR || reading.powerFactor);

  const DetailRow = ({ label, value, subValue }: { label: string; value: string; subValue?: string }) => (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
      <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-wider">{label}</p>
      <div className="flex items-baseline gap-2 flex-wrap">
        <p className="text-slate-900 font-black text-lg">{value || '--'}</p>
        {subValue && <p className="text-xs text-slate-500 font-bold">({subValue})</p>}
      </div>
    </div>
  );

  const TODGrid = ({ title, values }: { title: string; values: string[] }) => (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
      <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">{title}</h4>
      <div className="grid grid-cols-4 gap-3">
        {(values || Array(8).fill('')).map((v, i) => (
          <div key={i} className="text-center">
            <p className="text-[9px] font-bold text-slate-400 uppercase mb-1">Zone {i + 1}</p>
            <div className="bg-slate-50 border border-slate-100 py-2 rounded-lg">
              <p className="text-xs font-black text-slate-700">{v || '-'}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-white text-black px-4 py-3.5 md:px-6 shrink-0 border-b border-slate-200 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 md:gap-4 min-w-0">
            <button
              onClick={onBack}
              className="p-2 -ml-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base md:text-lg font-bold leading-none">Reading Details</h1>
                {isSolar && (
                  <span className="bg-amber-500 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-md">
                    Solar
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest mt-1 truncate">
                {c?.name}
              </p>
            </div>
          </div>
          <button
            onClick={onEdit}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors shrink-0 text-slate-700 font-bold text-xs uppercase cursor-pointer"
          >
            <Edit2 className="w-4 h-4 md:w-5 md:h-5" />
            <span className="hidden sm:inline">Edit</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 md:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto space-y-6 tabular-nums">
          {/* Top Overview: Account Card + Verification Status */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Consumer Info Card */}
            <div className="lg:col-span-7 bg-indigo-900 p-5 md:p-6 rounded-3xl text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                {isSolar ? <Sun className="w-24 h-24" /> : <Zap className="w-24 h-24" />}
              </div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-bold opacity-70 uppercase tracking-wider">Account Info</h3>
                  {isSolar && (
                    <span className="bg-amber-400 text-slate-900 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase">
                      Solar Net-Meter
                    </span>
                  )}
                </div>
                <p className="text-xl md:text-2xl font-black mb-4">{c?.accountNumber}</p>
                <div className="flex gap-2 flex-wrap">
                  <span className="bg-white/20 px-3 py-1 rounded-lg text-xs font-bold uppercase">Category: {c?.category}</span>
                  <span className="bg-white/20 px-3 py-1 rounded-lg text-xs font-bold uppercase">Load: {c?.sanctionedLoad || '--'} kW</span>
                  <span className="bg-white/20 px-3 py-1 rounded-lg text-xs font-bold uppercase">Main MF: {c?.mf || '1'}</span>
                  {isSolar && c?.checkMeterMf && (
                    <span className="bg-amber-400/25 px-3 py-1 rounded-lg text-xs font-bold uppercase">Check MF: {c.checkMeterMf}</span>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px] opacity-90">
                  {c?.meterSerialNumber && (
                    <p>{isSolar ? 'Main Meter:' : 'Meter #:'} <span className="font-bold text-white">{c.meterSerialNumber}</span></p>
                  )}
                  {isSolar && c?.checkMeterSerialNumber && (
                    <p>Check Meter: <span className="font-bold text-amber-200">{c.checkMeterSerialNumber}</span></p>
                  )}
                  {isSolar && c?.solarCapacity && (
                    <p>Solar Cap: <span className="font-bold text-amber-200">{c.solarCapacity} kWp</span></p>
                  )}
                  {c?.feederName && <p>Feeder: <span className="font-bold text-white">{c.feederName}</span></p>}
                  {c?.contractDemand && <p>CD: <span className="font-bold text-white">{c.contractDemand} kVA</span></p>}
                </div>
              </div>
            </div>

            {/* Verification Banners */}
            <div className={`lg:col-span-5 grid ${isSolar ? 'grid-cols-2 lg:grid-cols-1' : 'grid-cols-1'} gap-3`}>
              <div className={`flex items-center gap-3 p-4 md:p-5 rounded-2xl border-2 ${reading.mfVerified === 'Yes' ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                <div className={`p-2.5 rounded-full shrink-0 ${reading.mfVerified === 'Yes' ? 'bg-green-200 text-green-700' : 'bg-red-200 text-red-700'}`}>
                  {reading.mfVerified === 'Yes' ? <ShieldCheck className="w-5 h-5" /> : <X className="w-5 h-5" />}
                </div>
                <div>
                  <p className={`text-[10px] font-black uppercase tracking-wider ${reading.mfVerified === 'Yes' ? 'text-green-600' : 'text-red-600'}`}>
                    {isSolar ? 'Main MF' : 'MF Verification'}
                  </p>
                  <p className={`text-sm md:text-base font-bold ${reading.mfVerified === 'Yes' ? 'text-green-800' : 'text-red-800'}`}>
                    {reading.mfVerified === 'Yes' ? 'Verified' : 'Not Verified'}
                  </p>
                </div>
              </div>

              {isSolar && (
                <div className={`flex items-center gap-3 p-4 md:p-5 rounded-2xl border-2 ${reading.checkMfVerified === 'Yes' ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                  <div className={`p-2.5 rounded-full shrink-0 ${reading.checkMfVerified === 'Yes' ? 'bg-green-200 text-green-700' : 'bg-red-200 text-red-700'}`}>
                    {reading.checkMfVerified === 'Yes' ? <ShieldCheck className="w-5 h-5" /> : <X className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className={`text-[10px] font-black uppercase tracking-wider ${reading.checkMfVerified === 'Yes' ? 'text-green-600' : 'text-red-600'}`}>
                      Check MF
                    </p>
                    <p className={`text-sm md:text-base font-bold ${reading.checkMfVerified === 'Yes' ? 'text-green-800' : 'text-red-800'}`}>
                      {reading.checkMfVerified === 'Yes' ? 'Verified' : 'Not Verified'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Main Metrics */}
          {isSolar ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                <div>
                  <h3 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pl-1 flex items-center gap-1.5">
                    <ArrowDownLeft className="w-4 h-4" /> Main Meter — Import
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <DetailRow
                      label="Import kWh"
                      value={reading.kwh}
                      subValue={reading.kwh ? `${(parseFloat(reading.kwh) * mf).toFixed(2)} units` : undefined}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <DetailRow
                        label="Import kVAh"
                        value={reading.kvah}
                        subValue={reading.kvah ? `${(parseFloat(reading.kvah) * mf).toFixed(2)}` : undefined}
                      />
                      <DetailRow label="Import MDI" value={reading.mdi} />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-black text-emerald-700 uppercase tracking-widest mb-3 pl-1 flex items-center gap-1.5">
                    <ArrowUpRight className="w-4 h-4" /> Main Meter — Export
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <DetailRow
                      label="Export kWh"
                      value={reading.exportKwh || ''}
                      subValue={reading.exportKwh ? `${(parseFloat(reading.exportKwh) * mf).toFixed(2)} units` : undefined}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <DetailRow
                        label="Export kVAh"
                        value={reading.exportKvah || ''}
                        subValue={reading.exportKvah ? `${(parseFloat(reading.exportKvah) * mf).toFixed(2)}` : undefined}
                      />
                      <DetailRow label="Export MDI" value={reading.exportMdi || ''} />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 xl:col-span-1">
                  <h3 className="text-xs font-black text-amber-700 uppercase tracking-widest mb-3 pl-1 flex items-center gap-1.5">
                    <Sun className="w-4 h-4" /> Check Meter (Solar Generation)
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <DetailRow
                      label="Check kWh"
                      value={reading.checkKwh || ''}
                      subValue={reading.checkKwh ? `${(parseFloat(reading.checkKwh) * checkMf).toFixed(2)} units` : undefined}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <DetailRow
                        label="Check kVAh"
                        value={reading.checkKvah || ''}
                        subValue={reading.checkKvah ? `${(parseFloat(reading.checkKvah) * checkMf).toFixed(2)}` : undefined}
                      />
                      <DetailRow label="Check MDI" value={reading.checkMdi || ''} />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Zone Readings (TOD)</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <TODGrid title="Import TOD kWh" values={reading.todKwh} />
                  <TODGrid title="Import TOD kVAh" values={reading.todKvah} />
                  <TODGrid title="Export TOD kWh" values={reading.exportTodKwh || []} />
                  <TODGrid title="Export TOD kVAh" values={reading.exportTodKvah || []} />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Main Metrics</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <DetailRow
                    label="Total Energy (kWh)"
                    value={reading.kwh}
                    subValue={reading.kwh ? `${(parseFloat(reading.kwh) * mf).toFixed(2)} units` : undefined}
                  />
                  <DetailRow
                    label="Apparent (kVAh)"
                    value={reading.kvah}
                    subValue={reading.kvah ? `${(parseFloat(reading.kvah) * mf).toFixed(2)}` : undefined}
                  />
                  <DetailRow label="Max Demand (MDI)" value={reading.mdi} />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Zone Readings</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <TODGrid title="TOD kWh (Active Energy)" values={reading.todKwh} />
                  <TODGrid title="TOD kVAh (Apparent Energy)" values={reading.todKvah} />
                </div>
              </div>
            </>
          )}

          {/* Phase Parameters & Seals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {hasPhaseParams && (
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Phase Parameters</h3>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="grid grid-cols-3 gap-2 mb-4 pb-4 border-b border-slate-100">
                    <div className="text-center">
                      <div className="w-6 h-6 mx-auto rounded-full bg-red-100 text-red-600 font-bold flex items-center justify-center text-[10px] mb-2">R</div>
                      <div className="space-y-1">
                        <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100"><p className="text-xs font-black text-slate-700">{reading.voltageR || '-'}<span className="text-[9px] text-slate-400 ml-0.5">V</span></p></div>
                        <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100"><p className="text-xs font-black text-slate-700">{reading.currentR || '-'}<span className="text-[9px] text-slate-400 ml-0.5">A</span></p></div>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="w-6 h-6 mx-auto rounded-full bg-yellow-100 text-yellow-600 font-bold flex items-center justify-center text-[10px] mb-2">Y</div>
                      <div className="space-y-1">
                        <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100"><p className="text-xs font-black text-slate-700">{reading.voltageY || '-'}<span className="text-[9px] text-slate-400 ml-0.5">V</span></p></div>
                        <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100"><p className="text-xs font-black text-slate-700">{reading.currentY || '-'}<span className="text-[9px] text-slate-400 ml-0.5">A</span></p></div>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="w-6 h-6 mx-auto rounded-full bg-blue-100 text-blue-600 font-bold flex items-center justify-center text-[10px] mb-2">B</div>
                      <div className="space-y-1">
                        <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100"><p className="text-xs font-black text-slate-700">{reading.voltageB || '-'}<span className="text-[9px] text-slate-400 ml-0.5">V</span></p></div>
                        <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100"><p className="text-xs font-black text-slate-700">{reading.currentB || '-'}<span className="text-[9px] text-slate-400 ml-0.5">A</span></p></div>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between items-center px-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Power Factor</span>
                    <span className="text-base font-black text-slate-800">{reading.powerFactor || '-'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Seals Section */}
            <div className={hasPhaseParams ? '' : 'lg:col-span-2'}>
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Security &amp; Seals</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-3">
                  <Tag className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                      {isSolar ? 'Main Meter Removed Seals' : 'Removed Seals'}
                    </p>
                    <p className="text-sm font-bold text-slate-700 font-mono break-all">{reading.removedSeals || 'No record'}</p>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-3">
                  <Tag className="w-5 h-5 text-green-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                      {isSolar ? 'Main Meter Affixed Seals' : 'Affixed Seals'}
                    </p>
                    <p className="text-sm font-bold text-slate-700 font-mono break-all">{reading.affixedSeals || 'No record'}</p>
                  </div>
                </div>

                {isSolar && (
                  <>
                    <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm flex items-start gap-3">
                      <Tag className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-amber-700 uppercase tracking-wider mb-1">Check Meter Removed Seals</p>
                        <p className="text-sm font-bold text-slate-700 font-mono break-all">{reading.checkRemovedSeals || 'No record'}</p>
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm flex items-start gap-3">
                      <Tag className="w-5 h-5 text-green-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-amber-700 uppercase tracking-wider mb-1">Check Meter Affixed Seals</p>
                        <p className="text-sm font-bold text-slate-700 font-mono break-all">{reading.checkAffixedSeals || 'No record'}</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 pb-8 text-center opacity-50">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Recorded on {format(reading.date, 'PPP p')}</p>
            <p className="text-[9px] font-mono mt-1">ID: {reading.id}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('READINGS');
  const [lastView, setLastView] = useState<ViewState>('READINGS');
  const [consumers, setConsumers] = useState<Consumer[]>([]);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
  const [selectedConsumerId, setSelectedConsumerId] = useState<string | null>(null);
  const [selectedReadingId, setSelectedReadingId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  const [mfFilter, setMfFilter] = useState<'ALL' | 'VERIFIED' | 'NOT_VERIFIED'>('ALL');
  const [connectionFilter, setConnectionFilter] = useState<'ALL' | 'STANDARD' | 'SOLAR'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | MeterCategory>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftMfFilter, setDraftMfFilter] = useState<'ALL' | 'VERIFIED' | 'NOT_VERIFIED'>('ALL');
  const [draftConnectionFilter, setDraftConnectionFilter] = useState<'ALL' | 'STANDARD' | 'SOLAR'>('ALL');
  const [draftCategoryFilter, setDraftCategoryFilter] = useState<'ALL' | MeterCategory>('ALL');
  const [isExportOpen, setIsExportOpen] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmingBulkDelete, setConfirmingBulkDelete] = useState(false);

  useEffect(() => {
    handleRefresh();
  }, []);

  useEffect(() => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
    setConfirmingBulkDelete(false);
  }, [view]);

  const handleRefresh = () => {
    setConsumers(db.getConsumers());
    setReadings(db.getReadings());
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
      if (newSet.size === 0) {
        setIsSelectionMode(false);
        setConfirmingBulkDelete(false);
      }
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const enterSelectionMode = (id: string) => {
    setIsSelectionMode(true);
    setConfirmingBulkDelete(false);
    setSelectedIds(new Set([id]));
  };

  const exitSelectionMode = () => {
    setIsSelectionMode(false);
    setConfirmingBulkDelete(false);
    setSelectedIds(new Set());
  };

  const executeBulkDelete = () => {
    if (selectedIds.size === 0) return;

    if (view === 'CONSUMERS') {
      selectedIds.forEach(id => db.deleteConsumer(id));
    } else {
      selectedIds.forEach(id => db.deleteReading(id));
    }

    handleRefresh();
    exitSelectionMode();
  };

  const verifiedConsumerIds = useMemo(
    () => new Set(readings.filter(r => r.mfVerified === 'Yes').map(r => r.consumerId)),
    [readings]
  );

  const availableConsumerMeta = useMemo(() => {
    const catCounts = new Map<MeterCategory, number>();
    let solarCount = 0;
    let standardCount = 0;
    let verifiedCount = 0;
    let notVerifiedCount = 0;

    consumers.forEach(c => {
      catCounts.set(c.category, (catCounts.get(c.category) || 0) + 1);
      if (c.isSolar) solarCount += 1;
      else standardCount += 1;
      if (verifiedConsumerIds.has(c.id)) verifiedCount += 1;
      else notVerifiedCount += 1;
    });

    const categories = CATEGORIES.filter(cat => catCounts.has(cat)).map(cat => ({
      category: cat,
      count: catCounts.get(cat) || 0
    }));

    return { categories, solarCount, standardCount, verifiedCount, notVerifiedCount };
  }, [consumers, verifiedConsumerIds]);

  const availableReadingMeta = useMemo(() => {
    const catCounts = new Map<MeterCategory, number>();
    let solarCount = 0;
    let standardCount = 0;
    let verifiedCount = 0;
    let notVerifiedCount = 0;

    readings.forEach(r => {
      const c = consumers.find(item => item.id === r.consumerId);
      if (!c) return;
      catCounts.set(c.category, (catCounts.get(c.category) || 0) + 1);
      if (c.isSolar || r.isSolar) solarCount += 1;
      else standardCount += 1;
      if (r.mfVerified === 'Yes') verifiedCount += 1;
      else notVerifiedCount += 1;
    });

    const categories = CATEGORIES.filter(cat => catCounts.has(cat)).map(cat => ({
      category: cat,
      count: catCounts.get(cat) || 0
    }));

    return { categories, solarCount, standardCount, verifiedCount, notVerifiedCount };
  }, [readings, consumers]);

  useEffect(() => {
    const activeCats = view === 'CONSUMERS' ? availableConsumerMeta.categories : availableReadingMeta.categories;
    if (categoryFilter !== 'ALL' && !activeCats.some(item => item.category === categoryFilter)) {
      setCategoryFilter('ALL');
    }
    const activeMeta = view === 'CONSUMERS' ? availableConsumerMeta : availableReadingMeta;
    if (connectionFilter === 'SOLAR' && activeMeta.solarCount === 0) {
      setConnectionFilter('ALL');
    }
    if (connectionFilter === 'STANDARD' && activeMeta.standardCount === 0) {
      setConnectionFilter('ALL');
    }
  }, [view, availableConsumerMeta, availableReadingMeta, categoryFilter, connectionFilter]);

  const activeFilterCount =
    (mfFilter !== 'ALL' ? 1 : 0) +
    (categoryFilter !== 'ALL' ? 1 : 0) +
    (connectionFilter !== 'ALL' ? 1 : 0);

  const openFilterModal = () => {
    setDraftMfFilter(mfFilter);
    setDraftCategoryFilter(categoryFilter);
    setDraftConnectionFilter(connectionFilter);
    setIsFilterOpen(true);
  };

  const clearAllFilters = () => {
    setMfFilter('ALL');
    setCategoryFilter('ALL');
    setConnectionFilter('ALL');
  };

  const applyDraftFilters = () => {
    setMfFilter(draftMfFilter);
    setCategoryFilter(draftCategoryFilter);
    setConnectionFilter(draftConnectionFilter);
    setIsFilterOpen(false);
  };

  const resetDraftFilters = () => {
    setDraftMfFilter('ALL');
    setDraftCategoryFilter('ALL');
    setDraftConnectionFilter('ALL');
  };

  const draftMatchCount = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (view === 'CONSUMERS') {
      return consumers.filter(c => {
        if (q && !c.name.toLowerCase().includes(q) && !c.accountNumber.toLowerCase().includes(q)) return false;
        if (draftMfFilter === 'VERIFIED' && !verifiedConsumerIds.has(c.id)) return false;
        if (draftMfFilter === 'NOT_VERIFIED' && verifiedConsumerIds.has(c.id)) return false;
        if (draftCategoryFilter !== 'ALL' && c.category !== draftCategoryFilter) return false;
        if (draftConnectionFilter === 'SOLAR' && !c.isSolar) return false;
        if (draftConnectionFilter === 'STANDARD' && c.isSolar) return false;
        return true;
      }).length;
    }

    return readings.filter(r => {
      const c = consumers.find(item => item.id === r.consumerId);
      if (!c) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.accountNumber.toLowerCase().includes(q)) return false;
      if (draftMfFilter === 'VERIFIED' && r.mfVerified !== 'Yes') return false;
      if (draftMfFilter === 'NOT_VERIFIED' && r.mfVerified === 'Yes') return false;
      if (draftCategoryFilter !== 'ALL' && c.category !== draftCategoryFilter) return false;
      const solar = Boolean(c.isSolar || r.isSolar);
      if (draftConnectionFilter === 'SOLAR' && !solar) return false;
      if (draftConnectionFilter === 'STANDARD' && solar) return false;
      return true;
    }).length;
  }, [
    view,
    consumers,
    readings,
    verifiedConsumerIds,
    searchQuery,
    draftMfFilter,
    draftCategoryFilter,
    draftConnectionFilter
  ]);

  const displayReadings = useMemo(() => {
    let list = readings
      .map(r => ({
        ...r,
        consumer: consumers.find(c => c.id === r.consumerId)
      }))
      .filter(item => item.consumer);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        item =>
          item.consumer?.name.toLowerCase().includes(q) ||
          item.consumer?.accountNumber.toLowerCase().includes(q)
      );
    }

    if (view === 'READINGS') {
      if (mfFilter === 'VERIFIED') {
        list = list.filter(item => item.mfVerified === 'Yes');
      } else if (mfFilter === 'NOT_VERIFIED') {
        list = list.filter(item => item.mfVerified !== 'Yes');
      }

      if (connectionFilter === 'SOLAR') {
        list = list.filter(item => Boolean(item.consumer?.isSolar || item.isSolar));
      } else if (connectionFilter === 'STANDARD') {
        list = list.filter(item => !item.consumer?.isSolar && !item.isSolar);
      }

      if (categoryFilter !== 'ALL') {
        list = list.filter(item => item.consumer?.category === categoryFilter);
      }
    }

    if (view === 'CONSUMER_HISTORY' && selectedConsumerId) {
      list = list.filter(item => item.consumerId === selectedConsumerId);
    }

    return list.sort((a, b) => {
      if (sortBy === 'date') return b.date - a.date;
      const nameA = a.consumer?.name || '';
      const nameB = b.consumer?.name || '';
      return nameA.localeCompare(nameB);
    });
  }, [readings, consumers, searchQuery, sortBy, view, selectedConsumerId, mfFilter, connectionFilter, categoryFilter]);

  const sortedConsumers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    let result = consumers.filter(
      c => c.name.toLowerCase().includes(q) || c.accountNumber.toLowerCase().includes(q)
    );

    if (mfFilter === 'VERIFIED') {
      result = result.filter(c => verifiedConsumerIds.has(c.id));
    } else if (mfFilter === 'NOT_VERIFIED') {
      result = result.filter(c => !verifiedConsumerIds.has(c.id));
    }

    if (connectionFilter === 'SOLAR') {
      result = result.filter(c => Boolean(c.isSolar));
    } else if (connectionFilter === 'STANDARD') {
      result = result.filter(c => !c.isSolar);
    }

    if (categoryFilter !== 'ALL') {
      result = result.filter(c => c.category === categoryFilter);
    }

    return result.sort((a, b) => a.name.localeCompare(b.name));
  }, [consumers, verifiedConsumerIds, searchQuery, mfFilter, connectionFilter, categoryFilter]);

  const executeDeleteConsumer = (id: string) => {
    db.deleteConsumer(id);
    setConfirmingDeleteId(null);
    handleRefresh();
  };

  const executeDeleteReading = (id: string) => {
    db.deleteReading(id);
    setConfirmingDeleteId(null);
    handleRefresh();
  };

  const SelectableCard = ({ isSelected, children, onSelect, onClickNormal }: any) => {
    const timerRef = useRef<any>(null);

    const handleTouchStart = () => {
      timerRef.current = setTimeout(() => {
        if (!isSelectionMode) onSelect(true);
        timerRef.current = null;
      }, 500);
    };

    const handleTouchEnd = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        if (isSelectionMode) {
          onSelect(false);
        } else {
          onClickNormal();
        }
      }
    };

    return (
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={() => {
          if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
          }
        }}
        onMouseDown={handleTouchStart}
        onMouseUp={handleTouchEnd}
        onMouseLeave={() => {
          if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
          }
        }}
        className={`relative h-full transition-all duration-200 ${isSelected ? 'scale-[0.98]' : ''}`}
      >
        {children}
        {isSelectionMode && (
          <div className="absolute inset-y-0 left-0 w-12 flex items-center justify-center z-10">
            {isSelected ? (
              <div className="bg-indigo-600 rounded-full text-white p-0.5 shadow-sm">
                <CheckCircle2 className="w-5 h-5 fill-indigo-600" />
              </div>
            ) : (
              <Circle className="w-5 h-5 text-slate-300 fill-white" />
            )}
          </div>
        )}
      </div>
    );
  };

  if (view === 'READING_DETAIL' && selectedReadingId) {
    return (
      <ReadingDetailView
        readingId={selectedReadingId}
        onBack={() => setView(lastView)}
        onEdit={() => {
          const r = readings.find(item => item.id === selectedReadingId);
          if (r) {
            setSelectedConsumerId(r.consumerId);
            setView('EDIT_READING');
          }
        }}
      />
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-full w-full overflow-hidden bg-slate-50">
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col bg-white border-r border-slate-200 z-30">
        <div className="p-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-black text-slate-900 leading-none truncate">Meter Reading</h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Utility Console</p>
          </div>
        </div>

        <div className="p-4">
          <button
            onClick={() => setView('ADD_CONSUMER')}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-md shadow-indigo-100 flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Consumer</span>
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          <button
            onClick={() => setView('READINGS')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
              view === 'READINGS' || view === 'ADD_READING' || view === 'EDIT_READING'
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-3">
              <Activity className="w-5 h-5" />
              <span>Readings</span>
            </span>
            <span className="text-xs font-mono tabular-nums font-black opacity-75">{readings.length}</span>
          </button>

          <button
            onClick={() => setView('CONSUMERS')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
              view === 'CONSUMERS' || view === 'CONSUMER_HISTORY' || view === 'ADD_CONSUMER' || view === 'EDIT_CONSUMER'
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-3">
              <Users className="w-5 h-5" />
              <span>Consumers</span>
            </span>
            <span className="text-xs font-mono tabular-nums font-black opacity-75">{consumers.length}</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Summary</p>
          <div className="grid grid-cols-2 gap-2 tabular-nums">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Solar</p>
              <p className="text-sm font-black text-amber-700 mt-0.5">{availableConsumerMeta.solarCount}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Verified</p>
              <p className="text-sm font-black text-green-700 mt-0.5">{availableReadingMeta.verifiedCount}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className={`shrink-0 shadow-sm md:shadow-none border-b border-slate-200 z-40 transition-colors duration-300 ${isSelectionMode ? 'bg-slate-900 text-white' : 'bg-white text-black'} px-4 py-3.5 md:px-6 lg:px-8`}>
          {isSelectionMode ? (
            <div className="flex items-center justify-between h-full gap-2 max-w-[1600px] mx-auto">
              <div className="flex items-center gap-3">
                <button onClick={exitSelectionMode} className="p-2 -ml-2 rounded-xl hover:bg-white/10 active:bg-white/20 cursor-pointer">
                  <X className="w-6 h-6" />
                </button>
                <div>
                  <h1 className="text-base font-bold leading-none">{selectedIds.size} Selected</h1>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">Select items to manage</p>
                </div>
              </div>
              {confirmingBulkDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setConfirmingBulkDelete(false)}
                    className="bg-slate-700 hover:bg-slate-600 px-3 py-2 rounded-xl font-bold text-xs uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={executeBulkDelete}
                    className="bg-red-600 hover:bg-red-700 px-3.5 py-2 rounded-xl font-bold text-xs uppercase shadow-lg active:scale-95 cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmingBulkDelete(true)}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-xl font-bold text-xs uppercase shadow-lg active:scale-95 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              )}
            </div>
          ) : (
            <div className="max-w-[1600px] mx-auto">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {view !== 'READINGS' && view !== 'CONSUMERS' && (
                    <button
                      onClick={() => setView(view === 'CONSUMER_HISTORY' ? 'CONSUMERS' : 'READINGS')}
                      className="p-2 -ml-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors cursor-pointer"
                      aria-label="Back"
                    >
                      <ArrowLeft className="w-6 h-6" />
                    </button>
                  )}
                  <div className="min-w-0">
                    <h1 className="text-base md:text-lg font-bold leading-none truncate">
                      <span className="md:hidden">Meter Reading</span>
                      <span className="hidden md:inline">
                        {view === 'READINGS'
                          ? 'Readings'
                          : view === 'CONSUMERS'
                          ? 'Consumers'
                          : view.replace('_', ' ')}
                      </span>
                    </h1>
                    {view !== 'READINGS' && view !== 'CONSUMERS' && (
                      <p className="md:hidden text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                        {view.replace('_', ' ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Desktop inline search bar */}
                {(view === 'READINGS' || view === 'CONSUMERS') && (
                  <div className="hidden md:block relative flex-1 max-w-md">
                    <input
                      type="text"
                      placeholder={view === 'CONSUMERS' ? 'Search consumers by name or account...' : 'Search readings by consumer or account...'}
                      className="w-full bg-slate-100 border border-transparent focus:border-indigo-300 focus:bg-white rounded-xl py-2.5 pl-4 pr-10 text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-all"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 active:scale-90 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  {(view === 'READINGS' || view === 'CONSUMERS') && (
                    <button
                      onClick={openFilterModal}
                      aria-label="Filter"
                      title="Filter"
                      className={`relative p-2 md:px-3 md:py-2 border-2 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                        activeFilterCount > 0
                          ? 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Filter className="w-4 h-4" />
                      <span className="hidden md:inline text-xs font-bold uppercase">Filter</span>
                      {activeFilterCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 bg-indigo-700 text-white border border-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center leading-none">
                          {activeFilterCount}
                        </span>
                      )}
                    </button>
                  )}
                  <ExcelHandler
                    consumers={consumers}
                    readings={readings}
                    isOpen={isExportOpen}
                    onOpenChange={setIsExportOpen}
                    onDataChanged={handleRefresh}
                  />
                </div>
              </div>

              {/* Mobile search bar */}
              {(view === 'READINGS' || view === 'CONSUMERS') && !isExportOpen && (
                <div className="relative mt-3.5 md:hidden">
                  <input
                    type="text"
                    placeholder={view === 'CONSUMERS' ? 'Search consumers...' : 'Search readings...'}
                    className="w-full bg-slate-100 border-none rounded-xl py-3 pl-4 pr-10 text-slate-900 placeholder:text-slate-400 text-sm outline-none shadow-sm"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 p-1 active:scale-90"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        <main className="flex-1 p-3 md:p-6 lg:p-8 overflow-y-auto bg-slate-50">
          <div className="max-w-[1600px] mx-auto w-full">
            {view === 'READINGS' || view === 'CONSUMER_HISTORY' ? (
              <div className="space-y-4">
                {!isSelectionMode && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-black uppercase text-slate-400 tracking-tight mr-1 tabular-nums">
                        {displayReadings.length} Readings found
                      </span>
                      {view === 'READINGS' && mfFilter !== 'ALL' && (
                        <button
                          onClick={() => setMfFilter('ALL')}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase border active:scale-95 cursor-pointer ${
                            mfFilter === 'VERIFIED'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          {mfFilter === 'VERIFIED' ? 'MF Verified' : 'MF Not Verified'}
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {view === 'READINGS' && categoryFilter !== 'ALL' && (
                        <button
                          onClick={() => setCategoryFilter('ALL')}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 active:scale-95 cursor-pointer"
                        >
                          {categoryFilter}
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {view === 'READINGS' && connectionFilter !== 'ALL' && (
                        <button
                          onClick={() => setConnectionFilter('ALL')}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200 active:scale-95 cursor-pointer"
                        >
                          {connectionFilter === 'SOLAR' ? 'Solar' : 'Standard'}
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {view === 'READINGS' && activeFilterCount > 0 && (
                        <button
                          onClick={clearAllFilters}
                          className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-lg uppercase active:scale-95 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        onClick={() => setSortBy(sortBy === 'date' ? 'name' : 'date')}
                        className="text-[11px] font-bold text-indigo-600 bg-white hover:bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-lg uppercase shadow-sm active:scale-95 cursor-pointer"
                      >
                        {sortBy === 'date' ? 'Recent First' : 'Name A-Z'}
                      </button>
                    </div>
                  </div>
                )}

                {displayReadings.length === 0 ? (
                  <div className="text-center py-24 opacity-60">
                    <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="font-bold text-slate-400 text-xs uppercase tracking-widest">No readings found</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {displayReadings.map(item => {
                const isSolar = Boolean(item.consumer?.isSolar || item.isSolar);
                return (
                  <SelectableCard
                    key={item.id}
                    isSelected={selectedIds.has(item.id)}
                    onSelect={(isInit: boolean) => (isInit ? enterSelectionMode(item.id) : toggleSelection(item.id))}
                    onClickNormal={() => {
                      setLastView(view);
                      setSelectedReadingId(item.id);
                      setView('READING_DETAIL');
                    }}
                  >
                    <div
                      className={`bg-white p-5 rounded-3xl shadow-sm border h-full flex flex-col justify-between hover:border-indigo-200 cursor-pointer ${
                        selectedIds.has(item.id) ? 'border-indigo-500 ring-1 ring-indigo-500 pl-12' : 'border-slate-100'
                      } transition-all tabular-nums`}
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1 overflow-hidden">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-slate-800 text-sm uppercase truncate max-w-[160px] leading-tight">
                              {item.consumer?.name}
                            </h3>
                            <span className="bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 border border-indigo-100">
                              #{item.consumer?.accountNumber}
                            </span>
                            {isSolar && (
                              <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase shrink-0 flex items-center gap-1 border border-amber-200">
                                <Sun className="w-2.5 h-2.5" /> Solar
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 font-medium mt-1.5 flex items-center gap-1.5 uppercase">
                            <Calendar className="w-3 h-3 text-slate-300" />
                            {format(item.date, 'PPP p')}
                          </p>
                        </div>
                        {!isSelectionMode && (
                          <div
                            className="flex items-center gap-1 ml-2"
                            onClick={e => e.stopPropagation()}
                            onMouseDown={e => e.stopPropagation()}
                            onTouchStart={e => e.stopPropagation()}
                          >
                            {confirmingDeleteId === item.id ? (
                              <div className="flex gap-1">
                                <button onClick={() => setConfirmingDeleteId(null)} className="p-1.5 text-slate-400">
                                  <X className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => executeDeleteReading(item.id)}
                                  className="bg-red-500 text-white px-2 py-1 rounded-lg text-[10px] font-black uppercase"
                                >
                                  Del
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  onClick={() => {
                                    setSelectedReadingId(item.id);
                                    setSelectedConsumerId(item.consumerId);
                                    setView('EDIT_READING');
                                  }}
                                  className="p-1.5 text-slate-400 active:scale-90"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => setConfirmingDeleteId(item.id)} className="p-1.5 text-slate-300 active:scale-90">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {isSolar ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-3 gap-2">
                            <div className="bg-indigo-50/60 p-2 rounded-xl border border-indigo-100">
                              <p className="text-[8px] font-black text-indigo-500 uppercase">Imp kWh</p>
                              <p className="text-indigo-700 font-black text-xs">{item.kwh || '--'}</p>
                            </div>
                            <div className="bg-indigo-50/60 p-2 rounded-xl border border-indigo-100">
                              <p className="text-[8px] font-black text-indigo-500 uppercase">Imp kVAh</p>
                              <p className="text-indigo-700 font-black text-xs">{item.kvah || '--'}</p>
                            </div>
                            <div className="bg-indigo-50/60 p-2 rounded-xl border border-indigo-100">
                              <p className="text-[8px] font-black text-indigo-500 uppercase">Imp MDI</p>
                              <p className="text-indigo-700 font-black text-xs">{item.mdi || '--'}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="bg-emerald-50/70 p-2 rounded-xl border border-emerald-100">
                              <p className="text-[8px] font-black text-emerald-600 uppercase">Exp kWh</p>
                              <p className="text-emerald-700 font-black text-xs">{item.exportKwh || '--'}</p>
                            </div>
                            <div className="bg-emerald-50/70 p-2 rounded-xl border border-emerald-100">
                              <p className="text-[8px] font-black text-emerald-600 uppercase">Exp kVAh</p>
                              <p className="text-emerald-700 font-black text-xs">{item.exportKvah || '--'}</p>
                            </div>
                            <div className="bg-emerald-50/70 p-2 rounded-xl border border-emerald-100">
                              <p className="text-[8px] font-black text-emerald-600 uppercase">Exp MDI</p>
                              <p className="text-emerald-700 font-black text-xs">{item.exportMdi || '--'}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="bg-amber-50/70 p-2 rounded-xl border border-amber-100">
                              <p className="text-[8px] font-black text-amber-700 uppercase">Chk kWh</p>
                              <p className="text-amber-800 font-black text-xs">{item.checkKwh || '--'}</p>
                            </div>
                            <div className="bg-amber-50/70 p-2 rounded-xl border border-amber-100">
                              <p className="text-[8px] font-black text-amber-700 uppercase">Chk kVAh</p>
                              <p className="text-amber-800 font-black text-xs">{item.checkKvah || '--'}</p>
                            </div>
                            <div className="bg-amber-50/70 p-2 rounded-xl border border-amber-100">
                              <p className="text-[8px] font-black text-amber-700 uppercase">Chk MDI</p>
                              <p className="text-amber-800 font-black text-xs">{item.checkMdi || '--'}</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                            <p className="text-[7px] font-black text-slate-400 uppercase mb-0.5 tracking-tighter">kWh</p>
                            <p className="text-indigo-600 font-black text-xs">{item.kwh || '--'}</p>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                            <p className="text-[7px] font-black text-slate-400 uppercase mb-0.5 tracking-tighter">kVAh</p>
                            <p className="text-indigo-600 font-black text-xs">{item.kvah || '--'}</p>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                            <p className="text-[7px] font-black text-slate-400 uppercase mb-0.5 tracking-tighter">MDI</p>
                            <p className="text-indigo-600 font-black text-xs">{item.mdi || '--'}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </SelectableCard>
                );
              })}
                  </div>
                )}
          </div>
        ) : view === 'CONSUMERS' ? (
          <div className="space-y-4">
            {!isSelectionMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-black uppercase text-slate-400 tracking-tight mr-1 tabular-nums">
                    {sortedConsumers.length} {sortedConsumers.length === 1 ? 'Consumer' : 'Consumers'}
                  </span>
                  {mfFilter !== 'ALL' && (
                    <button
                      onClick={() => setMfFilter('ALL')}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase border active:scale-95 cursor-pointer ${
                        mfFilter === 'VERIFIED'
                          ? 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {mfFilter === 'VERIFIED' ? 'MF Verified' : 'MF Not Verified'}
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {categoryFilter !== 'ALL' && (
                    <button
                      onClick={() => setCategoryFilter('ALL')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 active:scale-95 cursor-pointer"
                    >
                      {categoryFilter}
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {connectionFilter !== 'ALL' && (
                    <button
                      onClick={() => setConnectionFilter('ALL')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200 active:scale-95 cursor-pointer"
                    >
                      {connectionFilter === 'SOLAR' ? 'Solar' : 'Standard'}
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearAllFilters}
                    className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg uppercase active:scale-95 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}

            {sortedConsumers.length === 0 ? (
              <div className="text-center py-20 opacity-60">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="font-bold text-slate-400 text-xs uppercase tracking-widest">No consumers found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {sortedConsumers.map(consumer => {
                  const hasVerification = readings.some(r => r.consumerId === consumer.id && r.mfVerified === 'Yes');

                  return (
                    <SelectableCard
                      key={consumer.id}
                      isSelected={selectedIds.has(consumer.id)}
                      onSelect={(isInit: boolean) => (isInit ? enterSelectionMode(consumer.id) : toggleSelection(consumer.id))}
                      onClickNormal={() => {}}
                    >
                      <div
                        className={`bg-white p-5 rounded-3xl shadow-sm border h-full flex flex-col justify-between ${
                          selectedIds.has(consumer.id) ? 'border-indigo-500 ring-1 ring-indigo-500 pl-12' : 'border-slate-100'
                        } transition-all tabular-nums`}
                      >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-slate-800 text-sm uppercase leading-tight">{consumer.name}</h3>
                          {consumer.isSolar && (
                            <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md text-[9px] font-black uppercase flex items-center gap-1 border border-amber-200">
                              <Sun className="w-2.5 h-2.5" /> Solar
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-indigo-500 font-bold mt-1 uppercase tracking-tight">
                          Acc: #{consumer.accountNumber}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className={`p-1.5 rounded-full transition-colors ${
                            hasVerification
                              ? 'bg-green-100 text-green-600'
                              : 'text-slate-300 opacity-50'
                          }`}
                          title={hasVerification ? 'MF Verified' : 'MF Not Verified'}
                        >
                          <ShieldCheck className={`w-4 h-4 ${hasVerification ? 'fill-green-200' : ''}`} />
                        </span>
                        {!isSelectionMode && (
                          <div
                            className="flex items-center gap-0.5"
                            onMouseDown={e => e.stopPropagation()}
                            onTouchStart={e => e.stopPropagation()}
                          >
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                setSelectedConsumerId(consumer.id);
                                setView('EDIT_CONSUMER');
                              }}
                              className="p-2 text-slate-400 active:scale-90"
                            >
                              <Edit2 className="w-5 h-5" />
                            </button>
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                setConfirmingDeleteId(consumer.id);
                              }}
                              className="p-2 text-slate-300 active:scale-90"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {confirmingDeleteId === consumer.id && !isSelectionMode && (
                      <div className="bg-red-50 p-4 rounded-2xl mb-4 flex items-center justify-between border border-red-100">
                        <span className="text-[11px] font-bold text-red-600 uppercase">Confirm Delete?</span>
                        <div className="flex gap-3">
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              setConfirmingDeleteId(null);
                            }}
                            className="text-[11px] font-bold text-slate-500 p-1 px-2"
                          >
                            NO
                          </button>
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              executeDeleteConsumer(consumer.id);
                            }}
                            className="bg-red-600 text-white px-4 py-1.5 rounded-lg text-[11px] font-bold shadow-sm shadow-red-200"
                          >
                            YES
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 mb-3 pointer-events-none">
                      <span className="bg-indigo-50 text-indigo-600 text-[10px] px-2.5 py-1 rounded-lg font-black uppercase border border-indigo-100">
                        {consumer.category}
                      </span>
                      <span className="bg-slate-50 text-slate-500 text-[10px] px-2.5 py-1 rounded-lg font-black uppercase border border-slate-100 flex items-center gap-1">
                        <Zap className="w-3 h-3 text-amber-500" /> {consumer.sanctionedLoad || '0'} kW
                      </span>
                      <span className="bg-slate-50 text-slate-500 text-[10px] px-2.5 py-1 rounded-lg font-black uppercase border border-slate-100">
                        CD: {consumer.contractDemand || '--'} kVA
                      </span>
                      <span className="bg-slate-50 text-slate-500 text-[10px] px-2.5 py-1 rounded-lg font-black uppercase border border-slate-100">
                        MF: {consumer.mf || '1'}
                      </span>
                      {consumer.isSolar && (
                        <span className="bg-amber-50 text-amber-800 text-[10px] px-2.5 py-1 rounded-lg font-black uppercase border border-amber-100">
                          Chk MF: {consumer.checkMeterMf || '1'}
                        </span>
                      )}
                    </div>

                    {(consumer.meterSerialNumber || (consumer.isSolar && (consumer.checkMeterSerialNumber || consumer.solarCapacity))) && (
                      <div className="mb-3 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100 text-[10px] font-bold text-slate-500 flex flex-wrap gap-x-3 gap-y-1 pointer-events-none">
                        {consumer.meterSerialNumber && (
                          <span className="flex items-center gap-1">
                            <Gauge className="w-3 h-3 text-indigo-500" />
                            {consumer.isSolar ? 'Main:' : 'Meter:'} {consumer.meterSerialNumber}
                          </span>
                        )}
                        {consumer.isSolar && consumer.checkMeterSerialNumber && (
                          <span className="flex items-center gap-1 text-amber-700">
                            <Sun className="w-3 h-3 text-amber-500" />
                            Check: {consumer.checkMeterSerialNumber}
                          </span>
                        )}
                        {consumer.isSolar && consumer.solarCapacity && (
                          <span className="text-amber-700">
                            Cap: {consumer.solarCapacity} kWp
                          </span>
                        )}
                      </div>
                    )}

                    <div
                      className="grid grid-cols-2 gap-3"
                      onMouseDown={e => e.stopPropagation()}
                      onTouchStart={e => e.stopPropagation()}
                    >
                      <button
                        onClick={e => {
                          if (isSelectionMode) {
                            toggleSelection(consumer.id);
                          } else {
                            e.stopPropagation();
                            setSelectedConsumerId(consumer.id);
                            setView('ADD_READING');
                          }
                        }}
                        className={`bg-indigo-600 text-white py-3.5 rounded-2xl text-[11px] font-black uppercase flex items-center justify-center gap-2 active:scale-95 transition-all shadow-md shadow-indigo-100 ${
                          isSelectionMode ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        <Plus className="w-4 h-4" /> Reading
                      </button>
                      <button
                        onClick={e => {
                          if (isSelectionMode) {
                            toggleSelection(consumer.id);
                          } else {
                            e.stopPropagation();
                            setSelectedConsumerId(consumer.id);
                            setView('CONSUMER_HISTORY');
                          }
                        }}
                        className={`bg-slate-100 text-slate-600 py-3.5 rounded-2xl text-[11px] font-black uppercase flex items-center justify-center gap-2 active:scale-95 transition-all border border-slate-200 ${
                          isSelectionMode ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        <Activity className="w-4 h-4" /> History
                      </button>
                    </div>
                  </div>
                </SelectableCard>
                  );
                })}
              </div>
            )}
          </div>
        ) : view === 'ADD_CONSUMER' || view === 'EDIT_CONSUMER' ? (
          <ConsumerForm
            consumerId={view === 'EDIT_CONSUMER' ? selectedConsumerId || undefined : undefined}
            onCancel={() => setView('CONSUMERS')}
            onSave={() => {
              handleRefresh();
              setSelectedConsumerId(null);
              setView('CONSUMERS');
            }}
          />
        ) : view === 'ADD_READING' || view === 'EDIT_READING' ? (
          <ReadingForm
            readingId={view === 'EDIT_READING' ? selectedReadingId || undefined : undefined}
            consumerId={selectedConsumerId || ''}
            onCancel={() => setView('READINGS')}
            onSave={() => {
              handleRefresh();
              setSelectedReadingId(null);
              setView('READINGS');
            }}
          />
        ) : null}
          </div>
        </main>

        {(view === 'READINGS' || view === 'CONSUMERS') && !isSelectionMode && (
          <nav className="md:hidden shrink-0 bg-white border-t border-slate-100 flex items-stretch z-30 h-20 shadow-[0_-4px_30px_rgba(0,0,0,0.06)]">
            <button
              onClick={() => setView('READINGS')}
              className={`flex-1 flex flex-col items-center justify-center gap-1.5 ${view === 'READINGS' ? 'text-indigo-600' : 'text-slate-400'}`}
            >
              <Activity className="w-6 h-6" />
              <span className="text-[10px] font-black uppercase tracking-[0.1em]">Readings</span>
            </button>

            <div className="relative w-20 flex justify-center">
              <button
                onClick={() => setView('ADD_CONSUMER')}
                className="absolute -top-7 bg-indigo-600 text-white rounded-full shadow-2xl border-4 border-white active:scale-90 transition-all flex items-center justify-center"
                style={{ width: '72px', height: '72px' }}
              >
                <Plus className="w-10 h-10" />
              </button>
            </div>

            <button
              onClick={() => setView('CONSUMERS')}
              className={`flex-1 flex flex-col items-center justify-center gap-1.5 ${view === 'CONSUMERS' ? 'text-indigo-600' : 'text-slate-400'}`}
            >
              <Users className="w-6 h-6" />
              <span className="text-[10px] font-black uppercase tracking-[0.1em]">Consumers</span>
            </button>
          </nav>
        )}
      </div>

      {isFilterOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 modal-blur"
            onClick={() => setIsFilterOpen(false)}
          >
            <div
              className="bg-white w-full max-w-sm md:max-w-lg rounded-3xl overflow-hidden flex flex-col shadow-2xl border-2 border-slate-200"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-900">
                    {view === 'CONSUMERS' ? 'Filter Consumers' : 'Filter Readings'}
                  </h2>
                </div>
                <button
                  onClick={() => setIsFilterOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 active:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-5 overflow-y-auto" style={{ maxHeight: '70vh' }}>
                {/* 1. MF Status Filter */}
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2.5">
                    1. MF Verification
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setDraftMfFilter('ALL')}
                      className={`py-2.5 px-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                        draftMfFilter === 'ALL'
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setDraftMfFilter(draftMfFilter === 'VERIFIED' ? 'ALL' : 'VERIFIED')}
                      className={`py-2.5 px-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                        draftMfFilter === 'VERIFIED'
                          ? 'bg-green-600 border-green-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      Verified ({view === 'CONSUMERS' ? availableConsumerMeta.verifiedCount : availableReadingMeta.verifiedCount})
                    </button>
                    <button
                      onClick={() => setDraftMfFilter(draftMfFilter === 'NOT_VERIFIED' ? 'ALL' : 'NOT_VERIFIED')}
                      className={`py-2.5 px-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                        draftMfFilter === 'NOT_VERIFIED'
                          ? 'bg-amber-500 border-amber-500 text-white'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      Unverified ({view === 'CONSUMERS' ? availableConsumerMeta.notVerifiedCount : availableReadingMeta.notVerifiedCount})
                    </button>
                  </div>
                </div>

                {/* 2. Category Filter */}
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2.5">
                    2. Consumer Category
                  </p>
                  {(view === 'CONSUMERS' ? availableConsumerMeta.categories : availableReadingMeta.categories).length === 0 ? (
                    <p className="text-xs text-slate-400 font-bold bg-slate-50 p-3 rounded-xl border border-slate-100">
                      No categories available yet
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setDraftCategoryFilter('ALL')}
                        className={`px-3 py-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                          draftCategoryFilter === 'ALL'
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        All Categories
                      </button>
                      {(view === 'CONSUMERS' ? availableConsumerMeta.categories : availableReadingMeta.categories).map(
                        ({ category, count }) => {
                          const active = draftCategoryFilter === category;
                          return (
                            <button
                              key={category}
                              onClick={() => setDraftCategoryFilter(active ? 'ALL' : category)}
                              className={`px-3 py-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                                active
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              {category} ({count})
                            </button>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>

                {/* Optional Connection Type (shown only if both Standard and Solar data exist) */}
                {(view === 'CONSUMERS'
                  ? availableConsumerMeta.solarCount > 0 && availableConsumerMeta.standardCount > 0
                  : availableReadingMeta.solarCount > 0 && availableReadingMeta.standardCount > 0) && (
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2.5">
                      3. Connection Type
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => setDraftConnectionFilter('ALL')}
                        className={`py-2.5 px-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                          draftConnectionFilter === 'ALL'
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        All
                      </button>
                      <button
                        onClick={() =>
                          setDraftConnectionFilter(draftConnectionFilter === 'STANDARD' ? 'ALL' : 'STANDARD')
                        }
                        className={`py-2.5 px-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                          draftConnectionFilter === 'STANDARD'
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        Standard
                      </button>
                      <button
                        onClick={() => setDraftConnectionFilter(draftConnectionFilter === 'SOLAR' ? 'ALL' : 'SOLAR')}
                        className={`py-2.5 px-2 rounded-xl border text-[11px] font-black uppercase transition-all active:scale-95 ${
                          draftConnectionFilter === 'SOLAR'
                            ? 'bg-amber-500 border-amber-500 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        Solar
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50 grid grid-cols-2 gap-3">
                <button
                  onClick={resetDraftFilters}
                  className="py-3 rounded-xl border border-slate-300 bg-white text-slate-700 font-black text-xs uppercase active:scale-95"
                >
                  Reset
                </button>
                <button
                  onClick={applyDraftFilters}
                  className="py-3 rounded-xl bg-indigo-600 text-white font-black text-xs uppercase shadow-md active:scale-95"
                >
                  Apply ({draftMatchCount})
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default App;