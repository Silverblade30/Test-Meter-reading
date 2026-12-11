import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Zap, Calculator, Sun, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { createInitialReadingState } from '../constants';

export type ReadingFormState = ReturnType<typeof createInitialReadingState>;

interface Props {
  isSolar: boolean;
  formData: ReadingFormState;
  setFormData: React.Dispatch<React.SetStateAction<ReadingFormState>>;
}

const TodAccordion: React.FC<{
  title: string;
  totalValue: string;
  zones: string[];
  onChangeZone: (idx: number, val: string) => void;
  accent?: 'indigo' | 'emerald';
}> = ({ title, totalValue, zones, onChangeZone, accent = 'indigo' }) => {
  const [open, setOpen] = useState(false);
  const total = parseFloat(totalValue) || 0;
  const sum = zones.reduce((acc, v) => acc + (parseFloat(v) || 0), 0);
  const diff = total - sum;
  const isMismatch = Math.abs(diff) > 0.01;

  const headerBg =
    accent === 'emerald'
      ? 'bg-emerald-50 hover:bg-emerald-100/70 text-emerald-800'
      : 'bg-slate-50 hover:bg-slate-100 text-slate-700';

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center justify-between px-3.5 py-3 transition-colors ${headerBg}`}
      >
        <span className="text-[11px] font-black uppercase tracking-wider">{title}</span>
        <div className="flex items-center gap-2">
          {zones.some(z => z.trim() !== '') && (
            <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-md ${isMismatch ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              Δ {diff.toFixed(2)}
            </span>
          )}
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>
      {open && (
        <div className="p-3 bg-white border-t border-slate-100">
          <div className="grid grid-cols-2 gap-2.5 mb-3">
            {zones.map((val, idx) => (
              <div key={idx}>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 ml-0.5">ZONE {idx + 1}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-900 outline-none focus:ring-1 focus:ring-indigo-500"
                  value={val}
                  onChange={e => onChangeZone(idx, e.target.value)}
                />
              </div>
            ))}
          </div>
          <div className={`p-2.5 rounded-xl border flex items-center justify-between ${isMismatch ? 'bg-red-50 border-red-100 text-red-700' : 'bg-green-50 border-green-100 text-green-700'}`}>
            <div className="flex items-center gap-2">
              <Calculator className="w-3.5 h-3.5" />
              <span className="text-[10px] font-black uppercase tracking-wider">Difference</span>
            </div>
            <span className="text-sm font-black font-mono">{diff.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

const ReadingFieldsSection: React.FC<Props> = ({ isSolar, formData, setFormData }) => {
  const [showPhaseParams, setShowPhaseParams] = useState(false);

  const labelClass = 'block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-0.5';
  const inputClass =
    'w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all placeholder:text-slate-300';

  const updateTod = (field: 'todKwh' | 'todKvah' | 'exportTodKwh' | 'exportTodKvah', index: number, value: string) => {
    setFormData(prev => {
      const next = [...(prev[field] || Array(8).fill(''))];
      next[index] = value;
      return { ...prev, [field]: next };
    });
  };

  const hasNetPreview = isSolar && (formData.kwh || formData.exportKwh || formData.kvah || formData.exportKvah);
  const netKwh = (parseFloat(formData.kwh) || 0) - (parseFloat(formData.exportKwh) || 0);
  const netKvah = (parseFloat(formData.kvah) || 0) - (parseFloat(formData.exportKvah) || 0);

  return (
    <div className="space-y-4">
      {isSolar ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* IMPORT CARD (MAIN METER BIDIRECTIONAL) */}
          <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-3.5 md:p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-indigo-100 pb-2.5">
              <div className="flex items-center gap-2 text-indigo-700">
                <ArrowDownLeft className="w-4 h-4 shrink-0" />
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider">Main Meter — Import</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Grid → Consumer</p>
                </div>
              </div>
              <span className="bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase px-2 py-0.5 rounded-md border border-indigo-100">
                Bidirectional
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Import kWh</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={formData.kwh}
                  onChange={e => setFormData(prev => ({ ...prev, kwh: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelClass}>Import kVAh</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={formData.kvah}
                  onChange={e => setFormData(prev => ({ ...prev, kvah: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Import MDI (kVA)</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="0.00"
                value={formData.mdi}
                onChange={e => setFormData(prev => ({ ...prev, mdi: e.target.value }))}
              />
            </div>

            <div className="space-y-2.5">
              <TodAccordion
                title="Import TOD (kWh)"
                totalValue={formData.kwh}
                zones={formData.todKwh}
                onChangeZone={(idx, val) => updateTod('todKwh', idx, val)}
                accent="indigo"
              />
              <TodAccordion
                title="Import TOD (kVAh)"
                totalValue={formData.kvah}
                zones={formData.todKvah}
                onChangeZone={(idx, val) => updateTod('todKvah', idx, val)}
                accent="indigo"
              />
            </div>
          </div>

          {/* EXPORT CARD (MAIN METER BIDIRECTIONAL) */}
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-3.5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-emerald-100 pb-2.5">
              <div className="flex items-center gap-2 text-emerald-700">
                <ArrowUpRight className="w-4 h-4 shrink-0" />
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider">Main Meter — Export</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Solar → Grid</p>
                </div>
              </div>
              <span className="bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase px-2 py-0.5 rounded-md border border-emerald-100">
                Bidirectional
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Export kWh</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={formData.exportKwh}
                  onChange={e => setFormData(prev => ({ ...prev, exportKwh: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelClass}>Export kVAh</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={formData.exportKvah}
                  onChange={e => setFormData(prev => ({ ...prev, exportKvah: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Export MDI (kVA)</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="0.00"
                value={formData.exportMdi}
                onChange={e => setFormData(prev => ({ ...prev, exportMdi: e.target.value }))}
              />
            </div>

            <div className="space-y-2.5">
              <TodAccordion
                title="Export TOD (kWh)"
                totalValue={formData.exportKwh}
                zones={formData.exportTodKwh}
                onChangeZone={(idx, val) => updateTod('exportTodKwh', idx, val)}
                accent="emerald"
              />
              <TodAccordion
                title="Export TOD (kVAh)"
                totalValue={formData.exportKvah}
                zones={formData.exportTodKvah}
                onChangeZone={(idx, val) => updateTod('exportTodKvah', idx, val)}
                accent="emerald"
              />
            </div>
          </div>
          </div>

          {hasNetPreview && (
            <div className="bg-slate-900 text-white rounded-2xl p-3.5 md:p-4 grid grid-cols-2 gap-3 tabular-nums">
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Net kWh (Imp − Exp)</p>
                <p className="text-sm md:text-base font-black font-mono text-amber-300 mt-0.5">{netKwh.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Net kVAh (Imp − Exp)</p>
                <p className="text-sm md:text-base font-black font-mono text-amber-300 mt-0.5">{netKvah.toFixed(2)}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* MAIN METER SEALS & VERIFICATION */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 md:p-4 space-y-3.5">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-100 pb-2">
              Main Meter Seals &amp; Verification
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Removed Seals</label>
                <input
                  type="text"
                  autoCapitalize="characters"
                  className={inputClass}
                  placeholder="Seal IDs"
                  value={formData.removedSeals}
                  onChange={e => setFormData(prev => ({ ...prev, removedSeals: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelClass}>Affixed Seals</label>
                <input
                  type="text"
                  autoCapitalize="characters"
                  className={inputClass}
                  placeholder="New IDs"
                  value={formData.affixedSeals}
                  onChange={e => setFormData(prev => ({ ...prev, affixedSeals: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Main Meter MF Verified?</label>
              <div className="flex gap-3">
                {(['Yes', 'No'] as const).map(opt => {
                  const isActive = formData.mfVerified === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, mfVerified: opt }))}
                      className={`flex-1 p-3 rounded-xl border-2 font-black text-xs uppercase transition-all ${
                        isActive
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CHECK METER CARD */}
          <div className="bg-white rounded-2xl border-2 border-amber-200 shadow-sm p-3.5 space-y-3.5">
            <div className="flex items-center gap-2 border-b border-amber-100 pb-2.5">
              <div className="p-1.5 rounded-lg bg-amber-500 text-white">
                <Sun className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Check Meter (Solar Gen)</h3>
                <p className="text-[9px] font-bold text-amber-700 uppercase">kWh, kVAh &amp; MDI</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Check kWh</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={formData.checkKwh}
                  onChange={e => setFormData(prev => ({ ...prev, checkKwh: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelClass}>Check kVAh</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="0.00"
                  value={formData.checkKvah}
                  onChange={e => setFormData(prev => ({ ...prev, checkKvah: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Check MDI (kVA)</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="0.00"
                value={formData.checkMdi}
                onChange={e => setFormData(prev => ({ ...prev, checkMdi: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Removed Seals</label>
                <input
                  type="text"
                  autoCapitalize="characters"
                  className={inputClass}
                  placeholder="Seal IDs"
                  value={formData.checkRemovedSeals}
                  onChange={e => setFormData(prev => ({ ...prev, checkRemovedSeals: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelClass}>Affixed Seals</label>
                <input
                  type="text"
                  autoCapitalize="characters"
                  className={inputClass}
                  placeholder="New IDs"
                  value={formData.checkAffixedSeals}
                  onChange={e => setFormData(prev => ({ ...prev, checkAffixedSeals: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Check Meter MF Verified?</label>
              <div className="flex gap-3">
                {(['Yes', 'No'] as const).map(opt => {
                  const isActive = formData.checkMfVerified === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, checkMfVerified: opt }))}
                      className={`flex-1 p-3 rounded-xl border-2 font-black text-xs uppercase transition-all ${
                        isActive
                          ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          </div>
        </>
      ) : (
        /* STANDARD CONNECTION READING FIELDS */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 md:p-5 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Cumm. kWh</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="0.00"
                value={formData.kwh}
                onChange={e => setFormData(prev => ({ ...prev, kwh: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClass}>Cumm. kVAh</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="0.00"
                value={formData.kvah}
                onChange={e => setFormData(prev => ({ ...prev, kvah: e.target.value }))}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className={labelClass}>MDI Peak Demand (kVA)</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="Peak load value"
                value={formData.mdi}
                onChange={e => setFormData(prev => ({ ...prev, mdi: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
            <TodAccordion
              title="TOD Readings (kWh)"
              totalValue={formData.kwh}
              zones={formData.todKwh}
              onChangeZone={(idx, val) => updateTod('todKwh', idx, val)}
              accent="indigo"
            />
            <TodAccordion
              title="TOD Readings (kVAh)"
              totalValue={formData.kvah}
              zones={formData.todKvah}
              onChangeZone={(idx, val) => updateTod('todKvah', idx, val)}
              accent="indigo"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Removed Seals</label>
              <input
                type="text"
                autoCapitalize="characters"
                className={inputClass}
                placeholder="Seal IDs"
                value={formData.removedSeals}
                onChange={e => setFormData(prev => ({ ...prev, removedSeals: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClass}>Affixed Seals</label>
              <input
                type="text"
                autoCapitalize="characters"
                className={inputClass}
                placeholder="New IDs"
                value={formData.affixedSeals}
                onChange={e => setFormData(prev => ({ ...prev, affixedSeals: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>MF Verification Completed?</label>
            <div className="flex gap-3">
              {(['Yes', 'No'] as const).map(opt => {
                const isActive = formData.mfVerified === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, mfVerified: opt }))}
                    className={`flex-1 p-3 rounded-xl border-2 font-black text-xs uppercase transition-all ${
                      isActive
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* PHASE PARAMETERS (COMMON) */}
      <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm bg-white">
        <button
          type="button"
          onClick={() => setShowPhaseParams(!showPhaseParams)}
          className="w-full flex items-center justify-between px-4 py-3.5 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-black text-slate-600 uppercase tracking-wider">Phase Parameters (RYB)</span>
          </div>
          {showPhaseParams ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showPhaseParams && (
          <div className="p-3.5 md:p-4 bg-white grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 items-end">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase mb-1.5 block">Voltage (Volts)</label>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500 rounded-l-lg z-10"></div>
                  <input type="text" inputMode="decimal" placeholder="R" className="w-full pl-3.5 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-red-500 transition-all text-center" value={formData.voltageR} onChange={e => setFormData(prev => ({ ...prev, voltageR: e.target.value }))} />
                </div>
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-yellow-500 rounded-l-lg z-10"></div>
                  <input type="text" inputMode="decimal" placeholder="Y" className="w-full pl-3.5 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-yellow-500 transition-all text-center" value={formData.voltageY} onChange={e => setFormData(prev => ({ ...prev, voltageY: e.target.value }))} />
                </div>
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-500 rounded-l-lg z-10"></div>
                  <input type="text" inputMode="decimal" placeholder="B" className="w-full pl-3.5 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-blue-500 transition-all text-center" value={formData.voltageB} onChange={e => setFormData(prev => ({ ...prev, voltageB: e.target.value }))} />
                </div>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase mb-1.5 block">Current (Amps)</label>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500 rounded-l-lg z-10"></div>
                  <input type="text" inputMode="decimal" placeholder="R" className="w-full pl-3.5 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-red-500 transition-all text-center" value={formData.currentR} onChange={e => setFormData(prev => ({ ...prev, currentR: e.target.value }))} />
                </div>
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-yellow-500 rounded-l-lg z-10"></div>
                  <input type="text" inputMode="decimal" placeholder="Y" className="w-full pl-3.5 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-yellow-500 transition-all text-center" value={formData.currentY} onChange={e => setFormData(prev => ({ ...prev, currentY: e.target.value }))} />
                </div>
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-500 rounded-l-lg z-10"></div>
                  <input type="text" inputMode="decimal" placeholder="B" className="w-full pl-3.5 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-blue-500 transition-all text-center" value={formData.currentB} onChange={e => setFormData(prev => ({ ...prev, currentB: e.target.value }))} />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1 ml-0.5 uppercase">Power Factor</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                className={inputClass}
                value={formData.powerFactor}
                onChange={e => setFormData(prev => ({ ...prev, powerFactor: e.target.value }))}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReadingFieldsSection;
