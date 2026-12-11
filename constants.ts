import { MeterCategory } from './types';

export const CATEGORIES: MeterCategory[] = ['DS', 'NRS', 'MS', 'LS', 'BS', 'AP'];

export const STORAGE_KEY_CONSUMERS = 'meterpro_consumers';
export const STORAGE_KEY_READINGS = 'meterpro_readings';

export const createEmptyTod = (): string[] => Array(8).fill('');

export const createInitialReadingState = () => ({
  kwh: '',
  kvah: '',
  mdi: '',
  todKwh: createEmptyTod(),
  todKvah: createEmptyTod(),
  exportKwh: '',
  exportKvah: '',
  exportMdi: '',
  exportTodKwh: createEmptyTod(),
  exportTodKvah: createEmptyTod(),
  checkKwh: '',
  checkKvah: '',
  checkMdi: '',
  removedSeals: '',
  affixedSeals: '',
  mfVerified: 'No' as 'Yes' | 'No',
  checkRemovedSeals: '',
  checkAffixedSeals: '',
  checkMfVerified: 'No' as 'Yes' | 'No',
  voltageR: '',
  voltageY: '',
  voltageB: '',
  currentR: '',
  currentY: '',
  currentB: '',
  powerFactor: ''
});

export const INITIAL_READING_STATE = createInitialReadingState();