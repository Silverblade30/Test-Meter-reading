import React, { useState, useEffect } from 'react';
import { db, generateId } from '../db';
import { Reading } from '../types';
import { createEmptyTod, createInitialReadingState } from '../constants';
import { User, Sun } from 'lucide-react';
import ReadingFieldsSection, { ReadingFormState } from './ReadingFieldsSection';

interface Props {
  readingId?: string;
  consumerId: string;
  onCancel: () => void;
  onSave: () => void;
}

const ReadingForm: React.FC<Props> = ({ readingId, consumerId, onCancel, onSave }) => {
  const [formData, setFormData] = useState<ReadingFormState>(() => createInitialReadingState());

  useEffect(() => {
    if (readingId) {
      const reading = db.getReadings().find(r => r.id === readingId);
      if (reading) {
        setFormData({
          kwh: reading.kwh || '',
          kvah: reading.kvah || '',
          mdi: reading.mdi || '',
          todKwh: reading.todKwh?.length === 8 ? [...reading.todKwh] : createEmptyTod(),
          todKvah: reading.todKvah?.length === 8 ? [...reading.todKvah] : createEmptyTod(),
          exportKwh: reading.exportKwh || '',
          exportKvah: reading.exportKvah || '',
          exportMdi: reading.exportMdi || '',
          exportTodKwh: reading.exportTodKwh?.length === 8 ? [...reading.exportTodKwh] : createEmptyTod(),
          exportTodKvah: reading.exportTodKvah?.length === 8 ? [...reading.exportTodKvah] : createEmptyTod(),
          checkKwh: reading.checkKwh || '',
          checkKvah: reading.checkKvah || '',
          checkMdi: reading.checkMdi || '',
          removedSeals: reading.removedSeals || '',
          affixedSeals: reading.affixedSeals || '',
          mfVerified: reading.mfVerified || 'No',
          checkRemovedSeals: reading.checkRemovedSeals || '',
          checkAffixedSeals: reading.checkAffixedSeals || '',
          checkMfVerified: reading.checkMfVerified || 'No',
          voltageR: reading.voltageR || '',
          voltageY: reading.voltageY || '',
          voltageB: reading.voltageB || '',
          currentR: reading.currentR || '',
          currentY: reading.currentY || '',
          currentB: reading.currentB || '',
          powerFactor: reading.powerFactor || ''
        });
      }
    }
  }, [readingId]);

  const consumer = db.getConsumers().find(c => c.id === consumerId);
  const isSolar = Boolean(consumer?.isSolar);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentReadings = db.getReadings();

    if (readingId) {
      const nextReadingId = generateId();
      const updatedReadings = currentReadings.map(r =>
        r.id === readingId ? { ...r, ...formData, id: nextReadingId, isSolar } : r
      );
      db.saveReadings(updatedReadings);
    } else {
      const newReading: Reading = {
        ...formData,
        id: generateId(),
        consumerId,
        date: Date.now(),
        isSolar
      };
      db.saveReadings([...currentReadings, newReading]);
    }

    onSave();
  };

  const isEditing = !!readingId;

  return (
    <form onSubmit={handleSubmit} className="max-w-6xl mx-auto space-y-4 pb-12 md:pb-8">
      <div className={`p-4 md:p-5 rounded-2xl border shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${isSolar ? 'bg-amber-50 border-amber-200' : 'bg-indigo-50 border-indigo-100'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={`text-white p-2.5 rounded-xl shadow-sm shrink-0 ${isSolar ? 'bg-amber-500' : 'bg-indigo-600'}`}>
            {isSolar ? <Sun className="w-5 h-5" /> : <User className="w-5 h-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-black text-slate-800 uppercase leading-none">
                {isEditing ? 'Update Entry' : 'New Entry'}
              </h2>
              {isSolar && (
                <span className="bg-amber-500 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-md">
                  Solar Net
                </span>
              )}
            </div>
            <p className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider mt-1 truncate">
              {consumer?.name} • #{consumer?.accountNumber}
            </p>
          </div>
        </div>

        <div className="pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-black/10 md:pl-5 grid grid-cols-2 md:flex md:items-center gap-3 md:gap-6 text-[10px] md:text-xs font-bold text-slate-600 tabular-nums shrink-0">
          <div>
            <span className="text-slate-400 uppercase block text-[9px]">{isSolar ? 'Main Meter' : 'Meter Sr.'}</span>
            <span>{consumer?.meterSerialNumber || '--'} (MF {consumer?.mf || '1'})</span>
          </div>
          {isSolar && (
            <div>
              <span className="text-amber-700 uppercase block text-[9px]">Check Meter</span>
              <span>{consumer?.checkMeterSerialNumber || '--'} (MF {consumer?.checkMeterMf || '1'})</span>
            </div>
          )}
        </div>
      </div>

      <ReadingFieldsSection isSolar={isSolar} formData={formData} setFormData={setFormData} />

      <div className="flex gap-3 pt-2 md:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 md:flex-none md:px-8 px-4 py-4 rounded-2xl bg-white border-2 border-slate-200 text-slate-600 font-bold hover:bg-slate-50 active:bg-slate-100 transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 md:flex-none md:px-10 px-4 py-4 rounded-2xl bg-indigo-600 text-white font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer"
        >
          {isEditing ? 'Update Record' : 'Save Record'}
        </button>
      </div>
    </form>
  );
};

export default ReadingForm;