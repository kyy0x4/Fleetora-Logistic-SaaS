export declare class AppService {
    getDashboard(): {
        diperbarui_pada: string;
        tenant: {
            id: string;
            nama: string;
        };
        kpi: {
            armada_aktif: number;
            ontime_persen: number;
            delay: number;
            tenko_belum_selesai: number;
        };
        armada: {
            plat: string;
            driver: string;
            status: string;
            kecepatan_kmh: number;
            diperbarui_pada: string;
        }[];
    };
    calculateCheckpointStatus(actualIso: string, targetIso: string, toleranceMinutes?: number): {
        status_ontime: string;
        selisih_menit: number;
    };
}
