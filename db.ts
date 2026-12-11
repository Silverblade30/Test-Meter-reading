import { Consumer, MeterCategory, Reading } from './types';
import { CATEGORIES, STORAGE_KEY_CONSUMERS, STORAGE_KEY_READINGS } from './constants';

export const generateId = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {}
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
};

const toStr = (val: unknown, fallback = ''): string => {
  if (val === null || val === undefined) return fallback;
  return String(val);
};

const normalizeTodArray = (arr: unknown): string[] => {
  const result = Array(8).fill('');
  if (Array.isArray(arr)) {
    for (let i = 0; i < 8; i++) {
      result[i] = toStr(arr[i], '');
    }
  }
  return result;
};

const normalizeDate = (val: unknown): number => {
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const num = Number(val);
    if (!isNaN(num)) return num;
    const parsed = Date.parse(val);
    if (!isNaN(parsed)) return parsed;
  }
  return Date.now();
};

export const normalizeConsumer = (raw: any): Consumer | null => {
  if (!raw || typeof raw !== 'object') return null;
  const name = toStr(raw.name).trim();
  const accountNumber = toStr(raw.accountNumber).trim();
  if (!name && !accountNumber) return null;

  const rawCat = toStr(raw.category, 'DS').toUpperCase() as MeterCategory;
  const category: MeterCategory = CATEGORIES.includes(rawCat) ? rawCat : 'DS';
  const isSolar = Boolean(
    raw.isSolar === true ||
    raw.isSolar === 'true' ||
    raw.isSolar === 'Yes' ||
    raw.checkMeterSerialNumber
  );

  return {
    id: toStr(raw.id) || generateId(),
    name: name || 'Unnamed Consumer',
    accountNumber: accountNumber || 'N/A',
    sanctionedLoad: toStr(raw.sanctionedLoad),
    contractDemand: toStr(raw.contractDemand),
    meterSerialNumber: toStr(raw.meterSerialNumber),
    feederName: toStr(raw.feederName),
    category,
    mf: toStr(raw.mf, '1') || '1',
    isSolar,
    solarCapacity: toStr(raw.solarCapacity),
    checkMeterSerialNumber: toStr(raw.checkMeterSerialNumber),
    checkMeterMf: toStr(raw.checkMeterMf, isSolar ? '1' : '') || (isSolar ? '1' : ''),
    createdAt: normalizeDate(raw.createdAt)
  };
};

export const normalizeReading = (raw: any): Reading | null => {
  if (!raw || typeof raw !== 'object') return null;
  const consumerId = toStr(raw.consumerId).trim();
  if (!consumerId) return null;

  const isSolar = Boolean(
    raw.isSolar === true ||
    raw.isSolar === 'true' ||
    raw.exportKwh ||
    raw.exportKvah ||
    raw.exportMdi ||
    raw.checkKwh ||
    raw.checkKvah ||
    raw.checkMdi
  );

  return {
    id: toStr(raw.id) || generateId(),
    consumerId,
    date: normalizeDate(raw.date),
    isSolar,
    kwh: toStr(raw.kwh ?? raw.importKwh),
    kvah: toStr(raw.kvah ?? raw.importKvah),
    mdi: toStr(raw.mdi ?? raw.importMdi),
    todKwh: normalizeTodArray(raw.todKwh ?? raw.importTodKwh),
    todKvah: normalizeTodArray(raw.todKvah ?? raw.importTodKvah),
    exportKwh: toStr(raw.exportKwh),
    exportKvah: toStr(raw.exportKvah),
    exportMdi: toStr(raw.exportMdi),
    exportTodKwh: normalizeTodArray(raw.exportTodKwh),
    exportTodKvah: normalizeTodArray(raw.exportTodKvah),
    checkKwh: toStr(raw.checkKwh),
    checkKvah: toStr(raw.checkKvah),
    checkMdi: toStr(raw.checkMdi),
    removedSeals: toStr(raw.removedSeals),
    affixedSeals: toStr(raw.affixedSeals),
    mfVerified: raw.mfVerified === 'Yes' ? 'Yes' : 'No',
    checkRemovedSeals: toStr(raw.checkRemovedSeals),
    checkAffixedSeals: toStr(raw.checkAffixedSeals),
    checkMfVerified: raw.checkMfVerified === 'Yes' ? 'Yes' : 'No',
    voltageR: toStr(raw.voltageR),
    voltageY: toStr(raw.voltageY),
    voltageB: toStr(raw.voltageB),
    currentR: toStr(raw.currentR),
    currentY: toStr(raw.currentY),
    currentB: toStr(raw.currentB),
    powerFactor: toStr(raw.powerFactor)
  };
};

export const db = {
  getConsumers: (): Consumer[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEY_CONSUMERS);
      if (!data) return [];
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeConsumer).filter((c): c is Consumer => c !== null);
    } catch (e) {
      console.error("Failed to read consumers from storage", e);
      return [];
    }
  },
  saveConsumers: (consumers: Consumer[]): boolean => {
    try {
      localStorage.setItem(STORAGE_KEY_CONSUMERS, JSON.stringify(consumers));
      return true;
    } catch (e) {
      console.error("Failed to save consumers to storage", e);
      return false;
    }
  },
  getReadings: (): Reading[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEY_READINGS);
      if (!data) return [];
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeReading).filter((r): r is Reading => r !== null);
    } catch (e) {
      console.error("Failed to read readings from storage", e);
      return [];
    }
  },
  saveReadings: (readings: Reading[]): boolean => {
    try {
      localStorage.setItem(STORAGE_KEY_READINGS, JSON.stringify(readings));
      return true;
    } catch (e) {
      console.error("Failed to save readings to storage", e);
      return false;
    }
  },
  deleteConsumer: (id: string) => {
    try {
      const consumers = db.getConsumers().filter(c => c.id !== id);
      const readings = db.getReadings().filter(r => r.consumerId !== id);
      db.saveConsumers(consumers);
      db.saveReadings(readings);
    } catch (e) {
      console.error("Failed to delete consumer", e);
    }
  },
  deleteReading: (id: string) => {
    try {
      const readings = db.getReadings().filter(r => r.id !== id);
      db.saveReadings(readings);
    } catch (e) {
      console.error("Failed to delete reading", e);
    }
  }
};