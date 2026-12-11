import React, { useState, useEffect } from 'react';
import { CATEGORIES, createInitialReadingState } from '../constants';
import { db, generateId } from '../db';
import { Consumer, Reading } from '../types';
import { ChevronDown, ChevronUp, Activity, AlertCircle, Sun, Gauge } from 'lucide-react';
import ReadingFieldsSection, { ReadingFormState } from './ReadingFieldsSection';

interface Props {
  consumerId?: string;
  onCancel: () => void;
  onSave: () => void;
}

const ConsumerForm: React.FC<Props> = ({ consumerId, onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    accountNumber: '',
    sanctionedLoad: '',
    contractDemand: '',
    meterSerialNumber: '',
    feederName: '',
    category: CATEGORIES[0],
    mf: '1',
    isSolar: false,
    solarCapacity: '',
    checkMeterSerialNumber: '',
    checkMeterMf: '1'
  });

  const [isDuplicate, setIsDuplicate] = useState(false);
  const [showInitialReading, setShowInitialReading] = useState(false);
  const [readingData, setReadingData] = useState<ReadingFormState>(() => createInitialReadingState());

  useEffect(() => {
    if (consumerId) {
      const consumer = db.getConsumers().find(c => c.id === consumerId);
      if (consumer) {
        setFormData({
          name: consumer.name,
          accountNumber: consumer.accountNumber,
          sanctionedLoad: consumer.sanctionedLoad,
          contractDemand: consumer.contractDemand || '',
          meterSerialNumber: consumer.meterSerialNumber || '',
          feederName: consumer.feederName || '',
          category: consumer.category,
          mf: consumer.mf || '1',
          isSolar: Boolean(consumer.isSolar),
          solarCapacity: consumer.solarCapacity || '',
          checkMeterSerialNumber: consumer.checkMeterSerialNumber || '',
          checkMeterMf: consumer.checkMeterMf || '1'
        });
      }
    }
  }, [consumerId]);

  const checkDuplicate = (accNum: string) => {
    const normalize = (str: unknown) => String(str || '').trim().toLowerCase();
    const checkAcc = normalize(accNum);
    if (!checkAcc) return false;

    const currentConsumers = db.getConsumers();
    return currentConsumers.some(
      c => (consumerId ? c.id !== consumerId : true) && normalize(c.accountNumber) === checkAcc
    );
  };

  const handleAccountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData(prev => ({ ...prev, accountNumber: val }));
    setIsDuplicate(checkDuplicate(val));
  };

  const hasInitialReadingInput = () => {
    return Boolean(
      readingData.kwh ||
      readingData.kvah ||
      readingData.mdi ||
      readingData.exportKwh ||
      readingData.exportKvah ||
      readingData.exportMdi ||
      readingData.checkKwh ||
      readingData.checkKvah ||
      readingData.checkMdi
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.accountNumber.trim()) return;

    if (checkDuplicate(formData.accountNumber)) {
      setIsDuplicate(true);
      return;
    }

    const sanitizedConsumerPayload = {
      ...formData,
      name: formData.name.trim(),
      accountNumber: formData.accountNumber.trim(),
      mf: formData.mf.trim() || '1',
      solarCapacity: formData.isSolar ? formData.solarCapacity.trim() : '',
      checkMeterSerialNumber: formData.isSolar ? formData.checkMeterSerialNumber.trim() : '',
      checkMeterMf: formData.isSolar ? formData.checkMeterMf.trim() || '1' : ''
    };

    const currentConsumers = db.getConsumers();

    if (consumerId) {
      const nextConsumerId = generateId();
      const updatedConsumers = currentConsumers.map(c =>
        c.id === consumerId ? { ...c, ...sanitizedConsumerPayload, id: nextConsumerId } : c
      );
      db.saveConsumers(updatedConsumers);

      const currentReadings = db.getReadings();
      if (currentReadings.some(r => r.consumerId === consumerId)) {
        const updatedReadings = currentReadings.map(r =>
          r.consumerId === consumerId ? { ...r, consumerId: nextConsumerId } : r
        );
        db.saveReadings(updatedReadings);
      }
    } else {
      const newConsumerId = generateId();
      const newConsumer: Consumer = {
        ...sanitizedConsumerPayload,
        id: newConsumerId,
        createdAt: Date.now()
      };

      db.saveConsumers([...currentConsumers, newConsumer]);

      if (showInitialReading && hasInitialReadingInput()) {
        const newReading: Reading = {
          ...readingData,
          id: generateId(),
          consumerId: newConsumerId,
          date: Date.now(),
          isSolar: sanitizedConsumerPayload.isSolar
        };
        const currentReadings = db.getReadings();
        db.saveReadings([...currentReadings, newReading]);
      }
    }

    onSave();
  };

  const isEditing = !!consumerId;
  const labelClass = 'block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-0.5 truncate';
  const inputClass =
    'w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-black font-bold focus:border-indigo-500 focus:bg-white outline-none transition-all placeholder:text-slate-300';

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl mx-auto space-y-4 pb-12 md:pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* CONSUMER DETAILS CARD */}
        <div className="lg:col-span-7 bg-white p-4 md:p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-lg font-black text-black uppercase tracking-tight">
            {isEditing ? 'Edit Consumer' : 'Add New Consumer'}
          </h2>

        {/* Connection Type Selector */}
        <div>
          <label className={labelClass}>Connection Type</label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, isSolar: false }))}
              className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2.5 ${
                !formData.isSolar
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <Gauge className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-black uppercase leading-tight">Standard</p>
                <p className={`text-[9px] font-bold uppercase mt-0.5 truncate ${!formData.isSolar ? 'text-indigo-100' : 'text-slate-400'}`}>
                  Single Meter
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, isSolar: true, checkMeterMf: prev.checkMeterMf || '1' }))}
              className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2.5 ${
                formData.isSolar
                  ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <Sun className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-black uppercase leading-tight">Solar Net</p>
                <p className={`text-[9px] font-bold uppercase mt-0.5 truncate ${formData.isSolar ? 'text-amber-50' : 'text-slate-400'}`}>
                  Main + Check
                </p>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label className={labelClass}>Consumer Full Name</label>
          <input
            required
            type="text"
            autoCapitalize="words"
            className={inputClass}
            placeholder="John Doe"
            value={formData.name}
            onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
          />
        </div>

        <div>
          <label className={labelClass}>Account Number</label>
          <div className="relative">
            <input
              required
              type="text"
              inputMode="text"
              className={`${inputClass} ${isDuplicate ? 'border-red-500 focus:border-red-500 bg-red-50 pr-10' : ''}`}
              placeholder="0000 0000 0000"
              value={formData.accountNumber}
              onChange={handleAccountChange}
            />
            {isDuplicate && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none flex items-center justify-center">
                <AlertCircle size={20} />
              </div>
            )}
          </div>
          {isDuplicate && (
            <p className="text-[11px] text-red-600 mt-1.5 ml-0.5 font-black uppercase tracking-wide">
              Duplicate Account Number
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className={labelClass}>Category</label>
            <select
              className={inputClass}
              value={formData.category}
              onChange={e => setFormData(prev => ({ ...prev, category: e.target.value as any }))}
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>SL (kW)</label>
            <input
              type="text"
              inputMode="decimal"
              className={inputClass}
              placeholder="0.00"
              value={formData.sanctionedLoad}
              onChange={e => setFormData(prev => ({ ...prev, sanctionedLoad: e.target.value }))}
            />
          </div>
          <div>
            <label className={labelClass}>CD (kVA)</label>
            <input
              type="text"
              inputMode="decimal"
              className={inputClass}
              placeholder="0.00"
              value={formData.contractDemand}
              onChange={e => setFormData(prev => ({ ...prev, contractDemand: e.target.value }))}
            />
          </div>
        </div>

        <div className={`grid ${formData.isSolar ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5`}>
          <div>
            <label className={labelClass}>11kV Feeder Name</label>
            <input
              type="text"
              className={inputClass}
              placeholder="Enter Feeder"
              value={formData.feederName}
              onChange={e => setFormData(prev => ({ ...prev, feederName: e.target.value }))}
            />
          </div>
          {formData.isSolar && (
            <div>
              <label className={labelClass}>Solar Cap (kWp)</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="e.g. 10.0"
                value={formData.solarCapacity}
                onChange={e => setFormData(prev => ({ ...prev, solarCapacity: e.target.value }))}
              />
            </div>
          )}
        </div>
      </div>

      {/* METER CARDS COLUMN */}
      <div className="lg:col-span-5 space-y-4">
        {/* METER 1: MAIN METER CARD */}
        <div className={`p-4 md:p-5 rounded-2xl border shadow-sm space-y-3 ${formData.isSolar ? 'bg-white border-indigo-200' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              {formData.isSolar ? 'Main Meter (Bidirectional)' : 'Meter Details'}
            </h3>
          </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label className={labelClass}>{formData.isSolar ? 'Main Meter Sr. No.' : 'Meter Serial Number'}</label>
            <input
              type="text"
              className={inputClass}
              placeholder="Enter Meter Sr. No."
              value={formData.meterSerialNumber}
              onChange={e => setFormData(prev => ({ ...prev, meterSerialNumber: e.target.value }))}
            />
          </div>
          <div>
            <label className={labelClass}>Main MF</label>
            <input
              type="text"
              inputMode="decimal"
              className={inputClass}
              placeholder="1"
              value={formData.mf}
              onChange={e => setFormData(prev => ({ ...prev, mf: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {/* METER 2: CHECK METER CARD (SOLAR ONLY) */}
      {formData.isSolar && (
        <div className="p-4 rounded-2xl border-2 border-amber-200 bg-white shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-amber-600" />
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              Check Meter (Solar Generation)
            </h3>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className={labelClass}>Check Meter Sr. No.</label>
              <input
                type="text"
                className={inputClass}
                placeholder="Enter Check Meter Sr. No."
                value={formData.checkMeterSerialNumber}
                onChange={e => setFormData(prev => ({ ...prev, checkMeterSerialNumber: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClass}>Check MF</label>
              <input
                type="text"
                inputMode="decimal"
                className={inputClass}
                placeholder="1"
                value={formData.checkMeterMf}
                onChange={e => setFormData(prev => ({ ...prev, checkMeterMf: e.target.value }))}
              />
            </div>
          </div>
        </div>
        )}
      </div>
    </div>

      {/* INITIAL READING TOGGLE & FULL-WIDTH SECTION */}
      {!isEditing && (
        <>
          <button
            type="button"
            onClick={() => setShowInitialReading(!showInitialReading)}
            className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
              showInitialReading
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <div className="flex items-center gap-3">
              <Activity className="w-4 h-4" />
              <span className="font-black text-xs uppercase tracking-tight">
                Include Initial {formData.isSolar ? 'Solar ' : ''}Reading?
              </span>
            </div>
            {showInitialReading ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showInitialReading && (
            <ReadingFieldsSection
              isSolar={formData.isSolar}
              formData={readingData}
              setFormData={setReadingData}
            />
          )}
        </>
      )}

      <div className="flex gap-3 pt-2 md:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 md:flex-none md:px-8 px-4 py-4 rounded-2xl bg-white border-2 border-slate-200 text-black font-black uppercase text-xs hover:bg-slate-50 active:bg-slate-100 transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isDuplicate}
          className={`flex-1 md:flex-none md:px-10 px-4 py-4 rounded-2xl font-black uppercase text-xs shadow-lg transition-all ${
            isDuplicate
              ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
              : 'bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 cursor-pointer'
          }`}
        >
          {isEditing ? 'Update' : 'Save'}
        </button>
      </div>
    </form>
  );
};

export default ConsumerForm;