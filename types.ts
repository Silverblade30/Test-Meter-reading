/** 
 * MeterPro Core Types System
 * This file defines the structures for consumers, readings, and UI states.
 **/

export type MeterCategory = 'DS' | 'NRS' | 'MS' | 'LS' | 'BS' | 'AP';

export interface Consumer {
  id: string;
  name: string;
  accountNumber: string;
  sanctionedLoad: string;
  contractDemand?: string;
  meterSerialNumber?: string;
  feederName?: string;
  category: MeterCategory;
  mf: string;
  // Solar Net-Metering Support (Two-Meter System)
  isSolar?: boolean;
  solarCapacity?: string;
  checkMeterSerialNumber?: string;
  checkMeterMf?: string;
  createdAt: number;
}

export interface Reading {
  id: string;
  consumerId: string;
  date: number;
  isSolar?: boolean;
  // Standard Meter / Solar Main Bidirectional Meter (Import)
  kwh: string;
  kvah: string;
  mdi: string;
  todKwh: string[];
  todKvah: string[];
  // Solar Main Bidirectional Meter (Export)
  exportKwh?: string;
  exportKvah?: string;
  exportMdi?: string;
  exportTodKwh?: string[];
  exportTodKvah?: string[];
  // Solar Check Meter
  checkKwh?: string;
  checkKvah?: string;
  checkMdi?: string;
  // Seals & Verification (Main Meter)
  removedSeals: string;
  affixedSeals: string;
  mfVerified: 'Yes' | 'No';
  // Seals & Verification (Check Meter)
  checkRemovedSeals?: string;
  checkAffixedSeals?: string;
  checkMfVerified?: 'Yes' | 'No';
  // Phase Parameters
  voltageR?: string;
  voltageY?: string;
  voltageB?: string;
  currentR?: string;
  currentY?: string;
  currentB?: string;
  powerFactor?: string;
}

export type ViewState =
  | 'READINGS'
  | 'CONSUMERS'
  | 'ADD_CONSUMER'
  | 'ADD_READING'
  | 'CONSUMER_HISTORY'
  | 'EDIT_CONSUMER'
  | 'EDIT_READING'
  | 'READING_DETAIL';