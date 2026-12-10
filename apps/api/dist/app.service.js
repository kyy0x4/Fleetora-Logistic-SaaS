var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Injectable } from '@nestjs/common';
let AppService = class AppService {
    getDashboard() {
        return {
            diperbarui_pada: new Date().toISOString(),
            tenant: { id: 'demo-tenant', nama: 'PT Logistik Nusantara' },
            kpi: { armada_aktif: 38, ontime_persen: 86, delay: 7, tenko_belum_selesai: 5 },
            armada: [
                { plat: 'B 9123 UT', driver: 'Budi Santoso', status: 'BERANGKAT', kecepatan_kmh: 48, diperbarui_pada: new Date().toISOString() },
                { plat: 'B 4451 TX', driver: 'Rudi Hartono', status: 'DITAHAN', kecepatan_kmh: 0, diperbarui_pada: new Date().toISOString() },
                { plat: 'B 7822 KJ', driver: 'Agus Prasetyo', status: 'DI_TUJUAN', kecepatan_kmh: 12, diperbarui_pada: new Date().toISOString() },
            ],
        };
    }
    calculateCheckpointStatus(actualIso, targetIso, toleranceMinutes = 15) {
        const actual = Date.parse(actualIso);
        const target = Date.parse(targetIso);
        if (Number.isNaN(actual) || Number.isNaN(target))
            throw new Error('Waktu tidak valid');
        const difference = Math.floor((actual - target) / 60000);
        return {
            status_ontime: difference > toleranceMinutes ? 'DELAY' : difference < 0 ? 'EARLY' : 'ONTIME',
            selisih_menit: difference,
        };
    }
};
AppService = __decorate([
    Injectable()
], AppService);
export { AppService };
//# sourceMappingURL=app.service.js.map