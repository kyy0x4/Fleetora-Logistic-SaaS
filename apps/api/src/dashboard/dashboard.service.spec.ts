import { describe, expect, it } from 'vitest';
import {
  ecoCategoryKey,
  ecoScoreDelta,
  ecoSeverity,
  ecoViolationDisplayId,
  formatDayLabel,
  formatMonthLabel,
  formatShortDateLabel,
  formatViolationTime,
} from './dashboard.service.js';

describe('ecoCategoryKey', () => {
  it('maps real Supabase jenis peringatan to frontend categories', () => {
    expect(ecoCategoryKey('Perlambatan Mendadak')).toBe('pengereman');
    expect(ecoCategoryKey('Kecepatan Melebihi Batas Aman')).toBe('overspeed');
    expect(ecoCategoryKey('Akselerasi Mendadak')).toBe('akselerasi');
    expect(ecoCategoryKey('Tikungan Tajam')).toBe('tikungan');
  });
});

describe('ecoSeverity', () => {
  it('marks Penting urgency as KRITIS', () => {
    expect(ecoSeverity('Perlambatan Mendadak', 'Penting', '-')).toBe('KRITIS');
  });

  it('derives overspeed severity from recorded speed', () => {
    expect(ecoSeverity('Kecepatan Melebihi Batas Aman', '-', '92')).toBe('KRITIS');
    expect(ecoSeverity('Kecepatan Melebihi Batas Aman', '-', '80')).toBe('PERINGATAN');
    expect(ecoSeverity('Kecepatan Melebihi Batas Aman', '-', '65')).toBe('RINGAN');
  });

  it('defaults other violations to PERINGATAN', () => {
    expect(ecoSeverity('Tikungan Tajam', '-', '-')).toBe('PERINGATAN');
  });
});

describe('ecoScoreDelta', () => {
  it('applies category base weight plus critical penalty', () => {
    expect(ecoScoreDelta('overspeed', 'KRITIS')).toBe(-4);
    expect(ecoScoreDelta('akselerasi', 'PERINGATAN')).toBe(-1);
  });
});

describe('Indonesian date labels', () => {
  it('formats day labels with Indonesian weekday and month', () => {
    expect(formatDayLabel('2026-12-09')).toBe('Rab, 09 Des');
    expect(formatDayLabel('2026-12-15')).toBe('Sel, 15 Des');
  });

  it('formats month labels', () => {
    expect(formatMonthLabel('2026-10-01')).toBe('Okt 2026');
  });

  it('formats violation times to HH:MM WIB', () => {
    expect(formatViolationTime('2026-10-06', '10:33:44 WIB')).toBe('06 Okt · 10:33 WIB');
  });

  it('formats short day labels for eco trend buckets', () => {
    expect(formatShortDateLabel('2026-12-09')).toBe('09 Des');
  });
});

describe('ecoViolationDisplayId', () => {
  it('uses the database id when present', () => {
    expect(ecoViolationDisplayId({ id: 421, plate: 'B 1', driver: 'A', jenis: 'Tikungan Tajam', waktu: '10:00:00 WIB' })).toBe('ECO-421');
  });

  it('synthesizes a stable id for imported rows without database id', () => {
    const row = { id: null, plate: 'B 9078 KEI', driver: 'SARTONO', jenis: 'Kecepatan Melebihi Batas Aman', waktu: '12:29:00 WIB' };
    expect(ecoViolationDisplayId(row)).toMatch(/^ECO-[0-9A-F]{8}$/);
    expect(ecoViolationDisplayId(row)).toBe(ecoViolationDisplayId({ ...row }));
  });
});
