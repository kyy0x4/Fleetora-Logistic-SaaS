import { Controller, Get, Query } from '@nestjs/common';
import {
  DashboardService,
  type EcoCategoryKey,
  type EcoSeverity,
  type LeadtimeRange,
} from './dashboard.service.js';

const RANGES: LeadtimeRange[] = ['7hari', '30hari', 'kuartal'];
const SEVERITIES: EcoSeverity[] = ['KRITIS', 'PERINGATAN', 'RINGAN'];
const CATEGORIES: EcoCategoryKey[] = ['pengereman', 'overspeed', 'akselerasi', 'tikungan'];

@Controller()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('/v1/dashboard/leadtime-trend')
  getLeadtimeTrend(@Query('range') range?: string) {
    const validRange = RANGES.includes(range as LeadtimeRange) ? (range as LeadtimeRange) : '7hari';
    return this.dashboardService.getLeadtimeTrend(validRange);
  }

  @Get('/v1/dashboard/eco-breakdown')
  getEcoBreakdown() {
    return this.dashboardService.getEcoBreakdown();
  }

  @Get('/v1/dashboard/eco-violations')
  getEcoViolations(
    @Query('limit') limit?: string,
    @Query('severity') severity?: string,
    @Query('category') category?: string,
    @Query('q') q?: string,
    @Query('offset') offset?: string,
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('customer') customer?: string,
    @Query('area') area?: string,
  ) {
    const validSeverity = SEVERITIES.includes(severity as EcoSeverity)
      ? (severity as EcoSeverity)
      : 'semua';
    const validCategory = CATEGORIES.includes(category as EcoCategoryKey)
      ? (category as EcoCategoryKey)
      : 'semua';
    const parsedLimit = Number.parseInt(limit ?? '', 10);
    const parsedOffset = Number.parseInt(offset ?? '', 10);
    return this.dashboardService.getEcoViolations({
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 6,
      severity: validSeverity,
      category: validCategory,
      q: (q ?? '').slice(0, 100),
      offset: Number.isFinite(parsedOffset) ? parsedOffset : 0,
      start,
      end,
      customer,
      area,
    });
  }

  @Get('/v1/dashboard/eco-trend')
  getEcoTrend(
    @Query('days') days?: string,
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('customer') customer?: string,
    @Query('area') area?: string,
  ) {
    const parsed = Number.parseInt(days ?? '', 10);
    return this.dashboardService.getEcoTrend({
      days: Number.isFinite(parsed) ? parsed : 14,
      start,
      end,
      customer,
      area,
    });
  }

  @Get('/v1/dashboard/eco-top-drivers')
  getEcoTopDrivers(
    @Query('mode') mode?: string,
    @Query('days') days?: string,
    @Query('limit') limit?: string,
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('customer') customer?: string,
    @Query('area') area?: string,
    @Query('category') category?: string,
  ) {
    const parsedDays = Number.parseInt(days ?? '', 10);
    const parsedLimit = Number.parseInt(limit ?? '', 10);
    const validCategory = CATEGORIES.includes(category as EcoCategoryKey)
      ? (category as EcoCategoryKey)
      : 'semua';
    return this.dashboardService.getEcoTopDrivers({
      mode: mode === 'safest' ? 'safest' : 'violators',
      days: Number.isFinite(parsedDays) ? parsedDays : 30,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 10,
      start,
      end,
      customer,
      area,
      category: validCategory,
    });
  }

  @Get('/v1/dashboard/eco-map-points')
  getEcoMapPoints(
    @Query('limit') limit?: string,
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('customer') customer?: string,
    @Query('area') area?: string,
    @Query('category') category?: string,
  ) {
    const parsedLimit = Number.parseInt(limit ?? '', 10);
    const validCategory = CATEGORIES.includes(category as EcoCategoryKey)
      ? (category as EcoCategoryKey)
      : 'semua';
    return this.dashboardService.getEcoMapPoints({
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 250,
      start,
      end,
      customer,
      area,
      category: validCategory,
    });
  }

  @Get('/v1/dashboard/eco-filter-options')
  getEcoFilterOptions() {
    return this.dashboardService.getEcoFilterOptions();
  }
}
