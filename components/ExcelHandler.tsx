import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import * as XLSX from 'xlsx';
import { Consumer, Reading } from '../types';
import { format } from 'date-fns';
import { CATEGORIES } from '../constants';
import { db, generateId, normalizeConsumer, normalizeReading } from '../db';

interface Props {
  consumers: Consumer[];
  readings: Reading[];
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onDataChanged?: () => void;
}

type ExportStep =
  | 'MENU'
  | 'CONNECTION_TYPE'
  | 'CATEGORY'
  | 'CONSUMER'
  | 'DATES'
  | 'EXPORT_JSON_VIEW'
  | 'IMPORT_MENU'
  | 'IMPORT_PASTE'
  | 'IMPORT_CONFIRM';

interface StagedImport {
  consumers: Consumer[];
  readings: Reading[];
  solarCount: number;
  sourceLabel: string;
}

const triggerBlobDownload = (content: BlobPart, mimeType: string, fileName: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

const ExcelHandler: React.FC<Props> = ({
  consumers,
  readings,
  isOpen: controlledIsOpen,
  onOpenChange,
  onDataChanged
}) => {
  const [localIsOpen, setLocalIsOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : localIsOpen;

  const setIsOpen = (open: boolean) => {
    setLocalIsOpen(open);
    if (onOpenChange) {
      onOpenChange(open);
    }
    if (!open) {
      setStatusMessage(null);
      setErrorMessage(null);
      setStagedImport(null);
      setStep('MENU');
    }
  };

  const [step, setStep] = useState<ExportStep>('MENU');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [exportedJsonText, setExportedJsonText] = useState('');
  const [stagedImport, setStagedImport] = useState<StagedImport | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonPreviewRef = useRef<HTMLTextAreaElement>(null);

  const buildBackupJson = (): string => {
    const latestConsumers = db.getConsumers();
    const latestReadings = db.getReadings();
    const payload = {
      app: 'MeterPro',
      version: 2,
      exportedAt: new Date().toISOString(),
      consumers: latestConsumers,
      readings: latestReadings
    };
    return JSON.stringify(payload, null, 2);
  };

  const handleExport = async (filteredReadings: Reading[], filenameSuffix: string) => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (filteredReadings.length === 0) {
      setErrorMessage('No readings found for the selected filter.');
      return;
    }

    setIsProcessing(true);

    try {
      const latestConsumers = db.getConsumers();
      const hasSolarInBatch = filteredReadings.some(reading => {
        const consumer =
          latestConsumers.find(c => c.id === reading.consumerId) ||
          consumers.find(c => c.id === reading.consumerId);
        return Boolean(consumer?.isSolar || reading.isSolar);
      });
      const hasNormalInBatch = filteredReadings.some(reading => {
        const consumer =
          latestConsumers.find(c => c.id === reading.consumerId) ||
          consumers.find(c => c.id === reading.consumerId);
        return !consumer?.isSolar && !reading.isSolar;
      });

      const dataRows = filteredReadings.map(reading => {
        const consumer =
          latestConsumers.find(c => c.id === reading.consumerId) ||
          consumers.find(c => c.id === reading.consumerId);
        const isSolar = Boolean(consumer?.isSolar || reading.isSolar);

        const parseNum = (val?: string) => {
          const n = parseFloat(val || '');
          return isNaN(n) ? 0 : n;
        };

        if (!hasSolarInBatch) {
          const todKwh = reading.todKwh || Array(8).fill('');
          const todKvah = reading.todKvah || Array(8).fill('');
          const kwhSum = todKwh.reduce((acc, v) => acc + parseNum(v), 0);
          const kvahSum = todKvah.reduce((acc, v) => acc + parseNum(v), 0);

          const row: Record<string, string | number> = {
            Date: format(new Date(reading.date), 'yyyy-MM-dd HH:mm'),
            Consumer: consumer?.name || 'N/A',
            Account: consumer?.accountNumber || 'N/A',
            Connection_Type: 'Normal',
            Category: consumer?.category || 'N/A',
            Load_kW: parseNum(consumer?.sanctionedLoad),
            Contract_Demand_kVA: parseNum(consumer?.contractDemand),
            Meter_Serial: consumer?.meterSerialNumber || 'N/A',
            MF: parseNum(consumer?.mf || '1') || 1,
            Feeder_11kV: consumer?.feederName || 'N/A',
            Cumm_kWh: parseNum(reading.kwh),
            Cumm_kVAh: parseNum(reading.kvah),
            MDI: parseNum(reading.mdi)
          };

          todKwh.forEach((val, i) => {
            row[`kWh_Z${i + 1}`] = parseNum(val);
          });
          row['Diff_kWh'] = parseFloat((parseNum(reading.kwh) - kwhSum).toFixed(2));

          todKvah.forEach((val, i) => {
            row[`kVAh_Z${i + 1}`] = parseNum(val);
          });
          row['Diff_kVAh'] = parseFloat((parseNum(reading.kvah) - kvahSum).toFixed(2));

          row['MF_Verified'] = reading.mfVerified;
          row['Removed_Seals'] = reading.removedSeals || '';
          row['Affixed_Seals'] = reading.affixedSeals || '';
          row['Volts_R'] = parseNum(reading.voltageR);
          row['Volts_Y'] = parseNum(reading.voltageY);
          row['Volts_B'] = parseNum(reading.voltageB);
          row['Amps_R'] = parseNum(reading.currentR);
          row['Amps_Y'] = parseNum(reading.currentY);
          row['Amps_B'] = parseNum(reading.currentB);
          row['PF'] = parseNum(reading.powerFactor);

          return row;
        }

        const row: Record<string, string | number> = {
          Date: format(new Date(reading.date), 'yyyy-MM-dd HH:mm'),
          Consumer: consumer?.name || 'N/A',
          Account: consumer?.accountNumber || 'N/A',
          Connection_Type: isSolar ? 'Solar' : 'Normal',
          Category: consumer?.category || 'N/A',
          Load_kW: parseNum(consumer?.sanctionedLoad),
          Contract_Demand_kVA: parseNum(consumer?.contractDemand),
          Solar_Capacity_kWp: isSolar ? parseNum(consumer?.solarCapacity) : 0,
          Main_Meter_Serial: consumer?.meterSerialNumber || 'N/A',
          Main_MF: parseNum(consumer?.mf || '1') || 1,
          Check_Meter_Serial: isSolar ? consumer?.checkMeterSerialNumber || 'N/A' : '',
          Check_MF: isSolar ? parseNum(consumer?.checkMeterMf || '1') || 1 : '',
          Feeder_11kV: consumer?.feederName || 'N/A'
        };

        if (hasNormalInBatch) {
          row['Cumm_kWh'] = parseNum(reading.kwh);
          row['Cumm_kVAh'] = parseNum(reading.kvah);
          row['MDI'] = parseNum(reading.mdi);
        }

        row['Import_kWh'] = parseNum(reading.kwh);
        row['Import_kVAh'] = parseNum(reading.kvah);
        row['Import_MDI'] = parseNum(reading.mdi);

        const impTodKwh = reading.todKwh || Array(8).fill('');
        impTodKwh.forEach((val, i) => {
          row[`Import_kWh_Z${i + 1}`] = parseNum(val);
        });
        const impKwhSum = impTodKwh.reduce((acc, v) => acc + parseNum(v), 0);
        row['Diff_Import_kWh'] = parseFloat((parseNum(reading.kwh) - impKwhSum).toFixed(2));

        const impTodKvah = reading.todKvah || Array(8).fill('');
        impTodKvah.forEach((val, i) => {
          row[`Import_kVAh_Z${i + 1}`] = parseNum(val);
        });
        const impKvahSum = impTodKvah.reduce((acc, v) => acc + parseNum(v), 0);
        row['Diff_Import_kVAh'] = parseFloat((parseNum(reading.kvah) - impKvahSum).toFixed(2));

        // Solar Export fields
        row['Export_kWh'] = isSolar ? parseNum(reading.exportKwh) : 0;
        row['Export_kVAh'] = isSolar ? parseNum(reading.exportKvah) : 0;
        row['Export_MDI'] = isSolar ? parseNum(reading.exportMdi) : 0;

        const expTodKwh = reading.exportTodKwh || Array(8).fill('');
        expTodKwh.forEach((val, i) => {
          row[`Export_kWh_Z${i + 1}`] = isSolar ? parseNum(val) : 0;
        });
        const expKwhSum = expTodKwh.reduce((acc, v) => acc + parseNum(v), 0);
        row['Diff_Export_kWh'] = isSolar ? parseFloat((parseNum(reading.exportKwh) - expKwhSum).toFixed(2)) : 0;

        const expTodKvah = reading.exportTodKvah || Array(8).fill('');
        expTodKvah.forEach((val, i) => {
          row[`Export_kVAh_Z${i + 1}`] = isSolar ? parseNum(val) : 0;
        });
        const expKvahSum = expTodKvah.reduce((acc, v) => acc + parseNum(v), 0);
        row['Diff_Export_kVAh'] = isSolar ? parseFloat((parseNum(reading.exportKvah) - expKvahSum).toFixed(2)) : 0;

        // Check Meter fields
        row['Check_kWh'] = isSolar ? parseNum(reading.checkKwh) : 0;
        row['Check_kVAh'] = isSolar ? parseNum(reading.checkKvah) : 0;
        row['Check_MDI'] = isSolar ? parseNum(reading.checkMdi) : 0;
        row['Check_MF_Verified'] = isSolar ? reading.checkMfVerified || 'No' : '';
        row['Check_Removed_Seals'] = isSolar ? reading.checkRemovedSeals || '' : '';
        row['Check_Affixed_Seals'] = isSolar ? reading.checkAffixedSeals || '' : '';

        // Main Seals & Phase Parameters
        row['Main_MF_Verified'] = reading.mfVerified;
        row['Main_Removed_Seals'] = reading.removedSeals || '';
        row['Main_Affixed_Seals'] = reading.affixedSeals || '';
        row['Volts_R'] = parseNum(reading.voltageR);
        row['Volts_Y'] = parseNum(reading.voltageY);
        row['Volts_B'] = parseNum(reading.voltageB);
        row['Amps_R'] = parseNum(reading.currentR);
        row['Amps_Y'] = parseNum(reading.currentY);
        row['Amps_B'] = parseNum(reading.currentB);
        row['PF'] = parseNum(reading.powerFactor);

        return row;
      });

      const worksheet = XLSX.utils.json_to_sheet(dataRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');

      const safeSuffix = filenameSuffix.replace(/[^a-zA-Z0-9]/g, '').substring(0, 15) || 'Report';
      const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
      const fileName = `Readings_${safeSuffix}_${timestamp}.xlsx`;
      const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      triggerBlobDownload(new Uint8Array(buffer), mimeType, fileName);
      setIsProcessing(false);
      setStep('MENU');
      setStatusMessage(`Downloaded ${fileName}.`);
    } catch (err) {
      setErrorMessage('Excel export failed: ' + (err as Error).message);
      setIsProcessing(false);
    }
  };

  const handleExportJSON = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const jsonString = buildBackupJson();
      const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
      const fileName = `MeterPro_Backup_${timestamp}.json`;
      const mimeType = 'application/json';

      triggerBlobDownload(jsonString, mimeType, fileName);
      setStatusMessage(`Downloaded backup: ${fileName}`);
    } catch (err) {
      setIsProcessing(false);
      setErrorMessage('Failed to export JSON backup: ' + (err as Error).message);
    }
  };

  const handleOpenJsonPreview = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setExportedJsonText(buildBackupJson());
    setStep('EXPORT_JSON_VIEW');
  };

  const handleCopyJson = async () => {
    setErrorMessage(null);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(exportedJsonText);
        setStatusMessage('Backup JSON copied to clipboard.');
        return;
      }
    } catch (e) {
      // Fall through to textarea selection fallback
    }
    try {
      if (jsonPreviewRef.current) {
        jsonPreviewRef.current.focus();
        jsonPreviewRef.current.select();
        document.execCommand('copy');
        setStatusMessage('Backup JSON copied to clipboard.');
      }
    } catch (e) {
      setErrorMessage('Copy blocked here. Long-press inside the box to select all and copy.');
    }
  };

  const parseAndStageImport = (rawText: string, sourceLabel: string) => {
    setErrorMessage(null);
    setStatusMessage(null);

    const cleaned = rawText.replace(/^\uFEFF/, '').trim();
    if (!cleaned) {
      setErrorMessage('The selected backup is empty.');
      return;
    }

    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      setErrorMessage('Invalid JSON format: ' + (err as Error).message);
      return;
    }

    const root = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    let rawConsumers = root?.consumers ?? root?.meterpro_consumers;
    let rawReadings = root?.readings ?? root?.meterpro_readings;

    if (typeof rawConsumers === 'string') {
      try {
        rawConsumers = JSON.parse(rawConsumers);
      } catch (e) {}
    }
    if (typeof rawReadings === 'string') {
      try {
        rawReadings = JSON.parse(rawReadings);
      } catch (e) {}
    }

    if (!Array.isArray(rawConsumers) || !Array.isArray(rawReadings)) {
      setErrorMessage('Invalid backup structure. Expected "consumers" and "readings" arrays.');
      return;
    }

    const normalizedConsumers = rawConsumers
      .map(normalizeConsumer)
      .filter((c): c is Consumer => c !== null);
    const normalizedReadings = rawReadings
      .map(normalizeReading)
      .filter((r): r is Reading => r !== null);

    setStagedImport({
      consumers: normalizedConsumers,
      readings: normalizedReadings,
      solarCount: normalizedConsumers.filter(c => c.isSolar).length,
      sourceLabel
    });
    setStep('IMPORT_CONFIRM');
  };

  const applyStagedImport = (mode: 'REPLACE' | 'MERGE') => {
    if (!stagedImport) return;
    setErrorMessage(null);

    let finalConsumers: Consumer[];
    let finalReadings: Reading[];

    if (mode === 'REPLACE') {
      finalConsumers = stagedImport.consumers;
      finalReadings = stagedImport.readings;
    } else {
      const existingConsumers = db.getConsumers();
      const existingReadings = db.getReadings();

      const consumerMap = new Map<string, Consumer>();
      const accountToId = new Map<string, string>();
      existingConsumers.forEach(c => {
        consumerMap.set(c.id, c);
        accountToId.set(c.accountNumber.trim().toLowerCase(), c.id);
      });

      const idRemap = new Map<string, string>();
      stagedImport.consumers.forEach(impC => {
        const accKey = impC.accountNumber.trim().toLowerCase();
        const existingIdByAcc = accountToId.get(accKey);

        if (existingIdByAcc) {
          // Account already exists: keep the user's current consumer data untouched
          idRemap.set(impC.id, existingIdByAcc);
        } else {
          // Distinct account number: add as a new consumer without overwriting any existing record whose ID matches
          let targetId = impC.id;
          while (consumerMap.has(targetId)) {
            targetId = generateId();
          }
          idRemap.set(impC.id, targetId);
          consumerMap.set(targetId, { ...impC, id: targetId });
          accountToId.set(accKey, targetId);
        }
      });

      const readingMap = new Map<string, Reading>();
      existingReadings.forEach(r => readingMap.set(r.id, r));
      stagedImport.readings.forEach(impR => {
        const mappedConsumerId = idRemap.get(impR.consumerId) || impR.consumerId;
        const existingR = readingMap.get(impR.id);

        if (existingR && existingR.consumerId === mappedConsumerId) {
          // Same reading already present for this consumer: keep existing record untouched
          return;
        }

        let targetReadingId = impR.id;
        while (readingMap.has(targetReadingId)) {
          targetReadingId = generateId();
        }
        readingMap.set(targetReadingId, {
          ...impR,
          id: targetReadingId,
          consumerId: mappedConsumerId
        });
      });

      finalConsumers = Array.from(consumerMap.values());
      finalReadings = Array.from(readingMap.values());
    }

    const okC = db.saveConsumers(finalConsumers);
    const okR = db.saveReadings(finalReadings);

    if (!okC || !okR) {
      setErrorMessage('Failed to save data to device storage (quota exceeded or restricted).');
      return;
    }

    if (onDataChanged) {
      onDataChanged();
    }

    const msg =
      mode === 'REPLACE'
        ? `Restored ${stagedImport.consumers.length} consumers and ${stagedImport.readings.length} readings.`
        : `Merged backup. Total now: ${finalConsumers.length} consumers and ${finalReadings.length} readings.`;

    setStagedImport(null);
    setPasteText('');
    setStep('MENU');
    setStatusMessage(msg);
  };

  const handleImportFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = e => {
      const content = String(e.target?.result || '');
      parseAndStageImport(content, file.name);
      event.target.value = '';
    };
    reader.onerror = () => {
      setErrorMessage('Could not read the selected file.');
      event.target.value = '';
    };
    reader.readAsText(file);
  };

  const { normalReadings, solarReadings } = useMemo(() => {
    const consumerSolarMap = new Map<string, boolean>();
    consumers.forEach(c => consumerSolarMap.set(c.id, Boolean(c.isSolar)));

    const normal: Reading[] = [];
    const solar: Reading[] = [];
    readings.forEach(r => {
      const isSolar = Boolean(consumerSolarMap.get(r.consumerId) || r.isSolar);
      if (isSolar) solar.push(r);
      else normal.push(r);
    });
    return { normalReadings: normal, solarReadings: solar };
  }, [consumers, readings]);

  const filteredConsumersList = useMemo(() => {
    const q = search.toLowerCase();
    return consumers
      .filter(c => c.name.toLowerCase().includes(q) || c.accountNumber.toLowerCase().includes(q))
      .slice(0, 30);
  }, [consumers, search]);

  const btnStyle =
    'w-full p-4 mb-2 bg-white border-2 border-slate-300 rounded-xl text-black font-bold text-sm text-center active:bg-slate-200 uppercase tracking-wide';
  const headStyle = 'text-black font-black text-lg mb-4 text-center uppercase tracking-widest';
  const closeStyle =
    'w-full p-4 mt-2 bg-red-600 text-white font-bold rounded-xl border-2 border-red-700 uppercase text-xs active:bg-red-800 shadow-md';

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-4 py-2 bg-white border-2 border-indigo-600 rounded-lg text-indigo-700 font-bold uppercase text-xs shadow-sm hover:bg-indigo-50 active:bg-indigo-100 transition-colors cursor-pointer"
      >
        Export
      </button>

      {isOpen &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 modal-blur">
            <div className="bg-white w-full max-w-sm md:max-w-lg rounded-3xl overflow-hidden flex flex-col shadow-2xl border-4 border-slate-900">
              <div className="p-6 overflow-y-auto" style={{ maxHeight: '85vh' }}>
                {statusMessage && (
                  <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold">
                    {statusMessage}
                  </div>
                )}
                {errorMessage && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold">
                    {errorMessage}
                  </div>
                )}

                {isProcessing ? (
                  <div className="py-20 text-center flex flex-col items-center justify-center gap-4">
                    <div className="w-14 h-14 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
                    <p className="text-black font-black text-lg tracking-tighter uppercase">Saving File</p>
                    <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">Please wait...</p>
                  </div>
                ) : (
                  <>
                    {step === 'MENU' && (
                      <div>
                        <h2 className={headStyle}>Export / Sync</h2>
                        <button onClick={() => handleExport(readings, 'Full')} className={btnStyle}>
                          Full Export (Excel)
                        </button>
                        <button
                          onClick={() => {
                            setErrorMessage(null);
                            setStatusMessage(null);
                            setStep('CONNECTION_TYPE');
                          }}
                          className={btnStyle}
                        >
                          By Connection Type (Excel)
                        </button>
                        <button onClick={() => setStep('CATEGORY')} className={btnStyle}>
                          By Category (Excel)
                        </button>
                        <button onClick={() => setStep('CONSUMER')} className={btnStyle}>
                          By Consumer (Excel)
                        </button>
                        <button onClick={() => setStep('DATES')} className={btnStyle}>
                          By Dates (Excel)
                        </button>

                        <div className="my-4 border-t-2 border-slate-200"></div>
                        <h3 className="text-slate-500 font-bold text-[10px] uppercase tracking-widest text-center mb-3">
                          Backup &amp; Restore ({consumers.length} Consumers • {readings.length} Readings)
                        </h3>
                        <button onClick={handleExportJSON} className={btnStyle}>
                          Export Data (JSON File)
                        </button>
                        <button onClick={handleOpenJsonPreview} className={btnStyle}>
                          Copy / View JSON Backup
                        </button>
                        <button
                          onClick={() => {
                            setErrorMessage(null);
                            setStatusMessage(null);
                            setStep('IMPORT_MENU');
                          }}
                          className={btnStyle}
                        >
                          Import Data (JSON)
                        </button>

                        <button onClick={() => setIsOpen(false)} className={closeStyle}>
                          Close
                        </button>
                      </div>
                    )}

                    {step === 'EXPORT_JSON_VIEW' && (
                      <div className="flex flex-col">
                        <h2 className={headStyle}>Backup JSON</h2>
                        <p className="text-slate-500 font-bold text-[10px] uppercase tracking-wider text-center mb-3">
                          Copy or download your full backup JSON:
                        </p>
                        <textarea
                          ref={jsonPreviewRef}
                          readOnly
                          className="w-full h-48 p-3 bg-slate-50 border-2 border-slate-300 rounded-xl font-mono text-[11px] text-black outline-none resize-none mb-3"
                          value={exportedJsonText}
                        />
                        <button
                          onClick={handleCopyJson}
                          className="w-full p-3.5 bg-indigo-600 text-white font-bold rounded-xl border-2 border-indigo-700 uppercase text-xs active:bg-indigo-800 shadow-md mb-2"
                        >
                          Copy JSON to Clipboard
                        </button>
                        <button
                          onClick={handleExportJSON}
                          className="w-full p-3.5 bg-white text-indigo-700 font-bold rounded-xl border-2 border-indigo-600 uppercase text-xs active:bg-indigo-50 mb-2"
                        >
                          Save JSON File
                        </button>
                        <button onClick={() => setStep('MENU')} className={closeStyle}>
                          Back
                        </button>
                      </div>
                    )}

                    {step === 'CONNECTION_TYPE' && (
                      <div>
                        <h2 className={headStyle}>Connection Type</h2>
                        <div className="space-y-2.5 mb-4">
                          <button
                            onClick={() => handleExport(normalReadings, 'Normal')}
                            className="w-full p-4 bg-white border-2 border-indigo-200 rounded-2xl text-left active:bg-indigo-50 flex items-center justify-between"
                          >
                            <div>
                              <p className="text-black font-black text-sm uppercase tracking-wide">Normal</p>
                              <p className="text-[11px] font-bold text-slate-400 uppercase mt-0.5">
                                Standard meter readings
                              </p>
                            </div>
                            <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-lg text-xs font-black">
                              {normalReadings.length}
                            </span>
                          </button>

                          <button
                            onClick={() => handleExport(solarReadings, 'Solar')}
                            className="w-full p-4 bg-amber-50/50 border-2 border-amber-300 rounded-2xl text-left active:bg-amber-100 flex items-center justify-between"
                          >
                            <div>
                              <p className="text-amber-900 font-black text-sm uppercase tracking-wide">Solar</p>
                              <p className="text-[11px] font-bold text-amber-700/80 uppercase mt-0.5">
                                Solar net-metering readings
                              </p>
                            </div>
                            <span className="bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-1 rounded-lg text-xs font-black">
                              {solarReadings.length}
                            </span>
                          </button>
                        </div>
                        <button
                          onClick={() => {
                            setErrorMessage(null);
                            setStep('MENU');
                          }}
                          className={closeStyle}
                        >
                          Back
                        </button>
                      </div>
                    )}

                    {step === 'CATEGORY' && (
                      <div>
                        <h2 className={headStyle}>Pick Type</h2>
                        <div className="grid grid-cols-2 gap-2 mb-4">
                          {CATEGORIES.map(cat => (
                            <button
                              key={cat}
                              onClick={() => {
                                const ids = new Set(consumers.filter(c => c.category === cat).map(c => c.id));
                                handleExport(readings.filter(r => ids.has(r.consumerId)), cat);
                              }}
                              className="p-5 bg-white border-2 border-slate-300 rounded-xl text-black font-black text-xs active:bg-slate-200"
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                        <button onClick={() => setStep('MENU')} className={closeStyle}>
                          Back
                        </button>
                      </div>
                    )}

                    {step === 'CONSUMER' && (
                      <div>
                        <h2 className={headStyle}>Pick Consumer</h2>
                        <div className="mb-4">
                          <input
                            type="text"
                            placeholder="Search..."
                            className="w-full bg-slate-50 border-2 border-slate-300 rounded-xl p-3 text-black font-bold outline-none"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto mb-4 p-2 bg-slate-50 rounded-2xl border border-slate-200">
                          {filteredConsumersList.map(c => (
                            <button
                              key={c.id}
                              onClick={() => handleExport(readings.filter(r => r.consumerId === c.id), c.name)}
                              className="w-full p-4 bg-white border border-slate-200 rounded-xl text-left active:bg-slate-100"
                            >
                              <p className="font-bold text-black text-sm uppercase truncate">{c.name}</p>
                            </button>
                          ))}
                        </div>
                        <button onClick={() => setStep('MENU')} className={closeStyle}>
                          Back
                        </button>
                      </div>
                    )}

                    {step === 'DATES' && (
                      <div className="space-y-4">
                        <h2 className={headStyle}>Range</h2>
                        <div className="grid grid-cols-1 gap-4">
                          <input
                            type="date"
                            className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold"
                            value={startDate}
                            onChange={e => setStartDate(e.target.value)}
                          />
                          <input
                            type="date"
                            className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold"
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                          />
                        </div>
                        <button
                          onClick={() => {
                            const start = new Date(startDate).getTime();
                            const end = new Date(endDate).getTime() + 86400000;
                            handleExport(readings.filter(r => r.date >= start && r.date <= end), 'Range');
                          }}
                          className="w-full p-4 bg-indigo-600 text-white font-bold rounded-xl border-2 border-indigo-700 uppercase text-xs"
                        >
                          Build Export
                        </button>
                        <button onClick={() => setStep('MENU')} className={closeStyle}>
                          Back
                        </button>
                      </div>
                    )}

                    {step === 'IMPORT_MENU' && (
                      <div>
                        <h2 className={headStyle}>Import Data</h2>
                        <p className="text-slate-500 font-bold text-[11px] text-center mb-4 uppercase tracking-wider leading-relaxed">
                          Choose an import method:
                        </p>

                        <div className="w-full mb-4 p-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center gap-2">
                          <span className="text-black font-extrabold text-xs uppercase tracking-wider block">
                            1. Select JSON File
                          </span>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".json,application/json,text/plain,*/*"
                            onChange={handleImportFileChange}
                            className="w-full text-xs font-semibold text-slate-600 cursor-pointer file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
                          />
                          <span className="text-[10px] text-slate-400 font-bold tracking-tight text-center block mt-1">
                            Pick your MeterPro_Backup_*.json file
                          </span>
                        </div>

                        <button
                          onClick={() => {
                            setErrorMessage(null);
                            setPasteText('');
                            setStep('IMPORT_PASTE');
                          }}
                          className="w-full p-4 mb-4 bg-white border-2 border-slate-300 hover:border-slate-400 rounded-xl text-indigo-600 font-bold text-sm text-center active:bg-slate-200 uppercase tracking-wide flex flex-col items-center justify-center gap-1 transition-all"
                        >
                          <span>2. Paste JSON Text</span>
                          <span className="text-[10px] text-slate-400 font-bold">Works everywhere even without file picker</span>
                        </button>

                        <button onClick={() => setStep('MENU')} className={closeStyle}>
                          Back
                        </button>
                      </div>
                    )}

                    {step === 'IMPORT_PASTE' && (
                      <div className="flex flex-col">
                        <h2 className={headStyle}>Paste JSON</h2>
                        <p className="text-slate-500 font-bold text-[10px] uppercase tracking-wider text-center mb-3">
                          Paste the entire content of your backup JSON below:
                        </p>

                        <textarea
                          className="w-full h-44 p-3 bg-slate-50 border-2 border-slate-300 rounded-xl font-mono text-xs text-black outline-none focus:border-indigo-500 transition-all resize-none mb-4"
                          placeholder='{"consumers": [...], "readings": [...]}'
                          value={pasteText}
                          onChange={e => setPasteText(e.target.value)}
                        />

                        <button
                          onClick={() => parseAndStageImport(pasteText, 'Pasted JSON')}
                          className="w-full p-4 bg-indigo-600 text-white font-bold rounded-xl border-2 border-indigo-700 uppercase text-xs active:bg-indigo-800 shadow-md mb-2"
                        >
                          Verify Backup
                        </button>

                        <button onClick={() => setStep('IMPORT_MENU')} className={closeStyle}>
                          Back
                        </button>
                      </div>
                    )}

                    {step === 'IMPORT_CONFIRM' && stagedImport && (
                      <div className="space-y-4">
                        <h2 className={headStyle}>Confirm Import</h2>
                        <div className="p-4 bg-indigo-50 border-2 border-indigo-200 rounded-2xl space-y-1.5 text-center">
                          <p className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">
                            Source: {stagedImport.sourceLabel}
                          </p>
                          <p className="text-base font-black text-slate-900">
                            {stagedImport.consumers.length} Consumers ({stagedImport.solarCount} Solar)
                          </p>
                          <p className="text-sm font-bold text-indigo-700">
                            {stagedImport.readings.length} Readings
                          </p>
                        </div>

                        <button
                          onClick={() => applyStagedImport('REPLACE')}
                          className="w-full p-4 bg-indigo-600 text-white font-bold rounded-xl border-2 border-indigo-700 uppercase text-xs active:bg-indigo-800 shadow-md"
                        >
                          Overwrite All Existing Data
                        </button>

                        <button
                          onClick={() => applyStagedImport('MERGE')}
                          className="w-full p-4 bg-white text-indigo-700 font-bold rounded-xl border-2 border-indigo-600 uppercase text-xs active:bg-indigo-50"
                        >
                          Merge with Existing Data
                        </button>

                        <button
                          onClick={() => {
                            setStagedImport(null);
                            setStep('IMPORT_MENU');
                          }}
                          className={closeStyle}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default ExcelHandler;