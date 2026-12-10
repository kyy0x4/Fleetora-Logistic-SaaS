import React from 'react'
import { motion } from 'motion/react'
import {
  CalendarDays, Check, ChevronDown, Download, MapPin, Plus, Search,
  SlidersHorizontal, Truck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { FleetVehicle } from '@/components/fleet-map'

const FleetMap = React.lazy(() => import('@/components/fleet-map').then(({ FleetMap: Map }) => ({ default: Map })))

type Props = { name: string; onNavigate: (name: string) => void }

const trips = [
  { id: 'TRP-2401', customer: 'Toko Melati', route: 'Gudang A — Toko Melati', vehicle: 'B 9123 UT', driver: 'Budi Santoso', status: 'BERANGKAT', target: '09:42 WIB', delay: 'Ontime' },
  { id: 'TRP-2402', customer: 'PT Samudra Logistik', route: 'Gudang A — Pelabuhan', vehicle: 'B 4451 TX', driver: 'Rudi Hartono', status: 'DITAHAN', target: 'Ditahan', delay: 'Tenko' },
  { id: 'TRP-2403', customer: 'Pabrik Cikarang', route: 'Pabrik Cikarang — Toko B', vehicle: 'B 7822 KJ', driver: 'Agus Prasetyo', status: 'DI_TUJUAN', target: '10:05 WIB', delay: '+3 menit' },
  { id: 'TRP-2404', customer: 'PT Sumber Rezeki', route: 'Gudang Timur — Depo Utama', vehicle: 'B 2109 RF', driver: 'Andi Wijaya', status: 'SELESAI', target: '10:25 WIB', delay: 'Ontime' },
]

const fallbackArmada: FleetVehicle[] = [
  { plate: 'B 9123 UT', driver: 'Budi Santoso', status: 'BERANGKAT', speed: 48, location: 'Jakarta Timur', position: [-6.2062, 106.9007] },
  { plate: 'B 4451 TX', driver: 'Rudi Hartono', status: 'DITAHAN', speed: 0, location: 'Gudang A', position: [-6.1366, 106.8798] },
  { plate: 'B 7822 KJ', driver: 'Agus Prasetyo', status: 'DI_TUJUAN', speed: 12, location: 'Toko Melati', position: [-6.333, 107.133] },
  { plate: 'B 2109 RF', driver: 'Andi Wijaya', status: 'OFFLINE', speed: 0, location: 'Pool Utama', position: [-6.245, 106.85] },
]

const checkpoints = [
  { name: 'Pool Utama', type: 'Titik awal', target: '07:00', actual: '06:54', status: 'SELESAI', delta: '-6 menit' },
  { name: 'Gudang A', type: 'Muat', target: '07:45', actual: '07:51', status: 'SELESAI', delta: '+6 menit' },
  { name: 'Rest Area KM 57', type: 'Transit', target: '08:40', actual: '08:38', status: 'SELESAI', delta: '-2 menit' },
  { name: 'Toko Melati', type: 'Bongkar', target: '09:30', actual: '—', status: 'BERIKUTNYA', delta: 'Target 09:30' },
]

function PageHeader({ title, description, action, onAction }: { title: string; description: string; action?: string; onAction?: () => void }) {
  return <div className="fleetora-module-heading mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[24px] font-semibold tracking-tight md:text-[28px]">{title}</h1><p className="mt-1 text-xs text-[#A9BDC9]">{description}</p></div>{action && <Button onClick={onAction}><Plus size={15} />{action}</Button>}</div>
}

function Panel({ title, detail, action, children, className = '' }: { title: string; detail?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={`fleetora-panel overflow-hidden rounded-xl border border-[#2E4F6B] bg-[#16314A] ${className}`}><div className="fleetora-panel-heading flex min-h-[62px] items-center justify-between px-4 py-3"><div><h2 className="text-sm font-semibold">{title}</h2>{detail && <p className="mt-1 text-[11px] text-[#A9BDC9]">{detail}</p>}</div>{action}</div>{children}</section>
}

function DemoBanner() {
  return <div className="demo-indicator mb-4 rounded-lg px-3 py-2 text-[11px]">Data demo · Nilai simulasi, bukan data operasional real-time.</div>
}

function FilterBar({ search = 'Cari data...', options = ['Semua status'] }: { search?: string; options?: string[] }) {
  return <div className="flex flex-wrap items-center gap-2 border-b border-[#2E4F6B] p-3">
    <label className="flex h-9 min-w-[180px] flex-1 items-center gap-2 rounded-lg border border-[#2E4F6B] px-3 text-[#A9BDC9]"><Search size={14} /><input className="w-full bg-transparent text-xs text-[#E8EFF3] outline-none placeholder:text-[#A9BDC9]" placeholder={search} /></label>
    <Button variant="secondary" size="sm"><CalendarDays size={13} />09 Des 2026<ChevronDown size={12} /></Button>
    {options.map((option) => <select key={option} aria-label={option} className="h-9 rounded-lg border border-[#2E4F6B] bg-[#16314A] px-2 text-xs text-[#A9BDC9]"><option>{option}</option><option>Aktif</option><option>Nonaktif</option></select>)}
    <Button variant="secondary" size="icon" aria-label="Filter lanjutan"><SlidersHorizontal size={14} /></Button>
  </div>
}

function TableView({ name, onNavigate }: Props) {
  const isVehicle = name === 'Armada'
  const isDriver = name === 'Driver'
  const isTenko = name.includes('Tenko') || name === 'Riwayat Tenko'
  const isEco = name.includes('Eco')
  const isLeadtime = name.includes('Leadtime')
  const title = isVehicle ? 'Daftar armada' : isDriver ? 'Daftar driver' : isTenko ? 'Riwayat pemeriksaan Tenko' : isEco ? 'Riwayat eco driving' : isLeadtime ? 'Performa leadtime per customer' : 'Daftar perjalanan'
  const rows = isVehicle
    ? [['B 9123 UT', 'Truk CDD', 'Budi Santoso', 'Aktif'], ['B 4451 TX', 'Truk Fuso', 'Rudi Hartono', 'Aktif'], ['B 7822 KJ', 'Truk Box', 'Agus Prasetyo', 'Aktif'], ['B 2109 RF', 'Truk CDD', 'Andi Wijaya', 'Offline']]
    : isDriver
      ? [['Budi Santoso', 'DR-001', 'B 9123 UT', 'Aktif'], ['Rudi Hartono', 'DR-002', 'B 4451 TX', 'Aktif'], ['Agus Prasetyo', 'DR-003', 'B 7822 KJ', 'Aktif'], ['Andi Wijaya', 'DR-004', 'B 2109 RF', 'Aktif']]
      : isTenko
        ? [['09:10 WIB', 'Budi Santoso', 'B 9123 UT', 'Normal'], ['08:52 WIB', 'Rudi Hartono', 'B 4451 TX', 'Abnormal'], ['08:30 WIB', 'Agus Prasetyo', 'B 7822 KJ', 'Perhatian'], ['08:15 WIB', 'Andi Wijaya', 'B 2109 RF', 'Normal']]
        : isEco
          ? [['09:12 WIB', 'B 9123 UT', 'Budi Santoso', 'Pengereman mendadak'], ['08:55 WIB', 'B 7822 KJ', 'Agus Prasetyo', 'Overspeed'], ['08:42 WIB', 'B 4451 TX', 'Rudi Hartono', 'Akselerasi berlebih']]
          : isLeadtime
            ? [['Toko Melati', '34', '88%', '3 jam 48 menit'], ['PT Samudra Logistik', '21', '76%', '4 jam 12 menit'], ['Pabrik Cikarang', '18', '92%', '2 jam 35 menit']]
            : trips.map((trip) => [trip.id, trip.route, trip.vehicle, trip.status])
  const headers = isVehicle ? ['Nomor polisi', 'Jenis armada', 'Driver aktif', 'Status'] : isDriver ? ['Nama driver', 'ID driver', 'Armada', 'Status'] : isTenko ? ['Waktu', 'Driver', 'Armada', 'Hasil'] : isEco ? ['Waktu', 'Armada', 'Driver', 'Jenis event'] : isLeadtime ? ['Customer', 'Total trip', 'Ontime', 'Leadtime aktual'] : ['ID trip', 'Rute', 'Armada', 'Status']
  return <><PageHeader title={name} description="Cari, filter, dan tinjau data operasional." action={isVehicle || isDriver ? `Tambah ${isVehicle ? 'armada' : 'driver'}` : undefined} onAction={() => window.alert('Form demo siap dihubungkan ke API.')} /><DemoBanner /><Panel title={title} detail="Menampilkan data contoh · Diperbarui 10 detik lalu" action={<Button variant="secondary" size="sm"><Download size={13} />Ekspor</Button>}><FilterBar search={isVehicle ? 'Cari plat nomor...' : isDriver ? 'Cari nama driver...' : 'Cari ID, rute, atau kendaraan...'} options={['Status', 'Customer']} /><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-[#16314A] text-[10px] uppercase tracking-wide text-[#A9BDC9]"><tr>{headers.map((header) => <th className="px-4 py-3 font-semibold" key={header}>{header}</th>)}<th className="px-4 py-3" /></tr></thead><tbody>{rows.map((row) => <tr key={row[0]} className="border-t border-[#2E4F6B] hover:bg-[#16314A]">{row.map((cell, j) => <td key={j} className="px-4 py-3.5">{j === 0 ? <b>{cell}</b> : j === 3 && ['Aktif', 'Normal', 'Ontime', 'SELESAI'].includes(cell) ? <Badge variant="info">{cell}</Badge> : j === 3 && ['Abnormal', 'DITAHAN'].includes(cell) ? <Badge variant="danger">{cell}</Badge> : cell}</td>)}<td className="px-4 py-3"><button className="text-[#A9BDC9]" onClick={() => onNavigate(isTenko ? 'Input Tenko' : 'Journal Trip')}>Detail →</button></td></tr>)}</tbody></table></div><div className="flex items-center justify-between border-t border-[#2E4F6B] px-4 py-3 text-[10px] text-[#A9BDC9]"><span>Menampilkan {rows.length} dari {rows.length} data demo</span><div className="flex gap-2"><Button variant="secondary" size="sm">Sebelumnya</Button><Button variant="secondary" size="sm">Berikutnya</Button></div></div></Panel></>
}

function Liveview({ onNavigate }: Props) {
  const [selected, setSelected] = React.useState(fallbackArmada[0])
  return <><PageHeader title="Liveview" description="Peta OpenStreetMap dengan titik posisi armada simulasi." /><DemoBanner /><div className="grid gap-4 xl:grid-cols-[320px_1fr]">
    <Panel title="Armada" detail="35 online · 3 offline"><FilterBar search="Cari plat atau driver..." options={['Status']} /><div className="max-h-[520px] overflow-y-auto">{fallbackArmada.map((vehicle) => <button key={vehicle.plate} onClick={() => setSelected(vehicle)} className={`flex w-full items-center gap-3 border-b border-[#2E4F6B] p-3 text-left ${selected.plate === vehicle.plate ? 'bg-[#2E4F6B]' : 'hover:bg-[#16314A]'}`}><span className="grid size-9 place-items-center rounded-lg bg-[#2E4F6B] text-[#A9BDC9]"><Truck size={15} /></span><span className="min-w-0 flex-1"><b className="block text-xs">{vehicle.plate}</b><small className="mt-1 block text-[10px] text-[#A9BDC9]">{vehicle.driver}</small></span><Badge variant={vehicle.status === 'DITAHAN' ? 'danger' : 'info'}>{vehicle.status.replaceAll('_', ' ')}</Badge></button>)}</div></Panel>
    <Panel title="Peta posisi armada" detail="OpenStreetMap · Posisi armada simulasi"><div className="fleetora-map relative h-[520px] overflow-hidden">
      <React.Suspense fallback={<div className="fleet-map-loading absolute inset-0 grid place-items-center text-xs" role="status">Memuat OpenStreetMap…</div>}>
        <FleetMap
          vehicles={fallbackArmada}
          selectedPlate={selected.plate}
          onSelect={(plate) => {
            const vehicle = fallbackArmada.find((item) => item.plate === plate)
            if (vehicle) setSelected(vehicle)
          }}
          className="absolute inset-0"
        />
      </React.Suspense>
      <div className="map-overlay selected-vehicle absolute bottom-4 left-4 w-[248px] rounded-xl p-3">
        <b className="block text-xs">{selected.plate} · {selected.driver}</b>
        <p className="mt-1 text-[10px] text-[#A9BDC9]">{selected.speed} km/jam · {selected.location}</p>
        <Button variant="ghost" size="sm" className="mt-1 !h-7 !px-0" onClick={() => onNavigate('Journal Trip')}>Buka detail kendaraan →</Button>
      </div>
    </div></Panel>
  </div></>
}

function Journal({ onNavigate }: Props) {
  return <><PageHeader title="Journal Trip" description="TRP-2401 · B 9123 UT · Gudang A — Toko Melati" action="Kembali ke trip" onAction={()=>onNavigate('Ringkasan Trip')} /><DemoBanner /><div className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]"><Panel title="Timeline checkpoint" detail="Semua waktu dalam WIB"><div className="p-5">{checkpoints.map((point,i)=><div key={point.name} className="relative grid grid-cols-[28px_1fr_auto] gap-3 pb-7 last:pb-0"><div className="relative flex justify-center"><span className={`z-10 grid size-7 place-items-center rounded-full ${i<3?'bg-[#2E4F6B] text-[#A9BDC9]':'bg-[#16314A] text-[#A9BDC9]'}`}>{i<3?<Check size={14}/>:<MapPin size={14}/>}</span>{i<checkpoints.length-1&&<span className="absolute top-7 h-full w-px bg-[#2E4F6B]"/>}</div><div><b className="text-xs">{point.name}</b><p className="mt-1 text-[10px] text-[#A9BDC9]">{point.type} · Target {point.target} · Aktual {point.actual}</p></div><div className="text-right"><Badge variant={i<3?'info':'neutral'}>{point.status}</Badge><p className="mt-2 text-[10px] text-[#A9BDC9]">{point.delta}</p></div></div>)}</div></Panel><Panel title="Ringkasan perjalanan" detail="Data trip terpilih"><div className="grid grid-cols-2 gap-3 p-4">{[['Driver','Budi Santoso'],['Armada','B 9123 UT'],['Customer','Toko Melati'],['Jarak tempuh','126 km'],['Berangkat','06:54 WIB'],['ETA','09:30 WIB']].map(([label,value])=><div className="rounded-lg bg-[#16314A] p-3" key={label}><span className="block text-[10px] text-[#A9BDC9]">{label}</span><b className="mt-1 block text-xs">{value}</b></div>)}</div><div className="border-t border-[#2E4F6B] p-4"><h3 className="text-xs font-bold">Catatan dispatcher</h3><p className="mt-2 text-[11px] leading-5 text-[#A9BDC9]">Checkpoint berikutnya berada di Toko Melati. Pantau waktu kedatangan sesuai target.</p></div></Panel></div></>
}

function TenkoForm() {
  const [submitted,setSubmitted]=React.useState(false)
  const [driver,setDriver]=React.useState('')
  const [checks,setChecks]=React.useState([false,false,false,false])
  const completed=checks.filter(Boolean).length
  return <><PageHeader title="Input Tenko" description="Pemeriksaan driver sebelum keberangkatan · Template standar v1" /><DemoBanner /><div className="mx-auto max-w-[860px]"><Panel title="Pemeriksaan driver" detail={`Progress ${completed} dari ${checks.length} item selesai`}><div className="space-y-5 p-4 md:p-6"><label className="block text-xs font-semibold">Pilih driver dan trip<select value={driver} onChange={(e)=>setDriver(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#2E4F6B] bg-[#16314A] px-3 text-sm font-normal"><option value="">Pilih driver...</option><option>Budi Santoso — B 9123 UT</option><option>Rudi Hartono — B 4451 TX</option><option>Agus Prasetyo — B 7822 KJ</option></select></label><div className="space-y-2">{['Kondisi kesehatan driver baik','Tidak ada indikasi alkohol','Kondisi kendaraan layak jalan','Dokumen perjalanan tersedia'].map((label,i)=><label key={label} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-[#2E4F6B] px-3"><input type="checkbox" checked={checks[i]} onChange={(e)=>setChecks(checks.map((v,j)=>j===i?e.target.checked:v))} className="size-4 accent-[#A9BDC9]"/><span className="flex-1 text-xs">{label}</span><span className="text-[10px] text-[#A9BDC9]">Wajib</span></label>)}</div><label className="block text-xs font-semibold">Catatan pemeriksaan<textarea className="mt-2 min-h-20 w-full rounded-lg border border-[#2E4F6B] p-3 text-xs font-normal outline-none focus:border-[#5F7F98]" placeholder="Tambahkan catatan bila diperlukan" /></label><div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2E4F6B] pt-4"><span className="text-[11px] text-[#A9BDC9]">Hasil pemeriksaan akan disimpan sebagai record baru.</span><Button disabled={!driver||completed<checks.length||submitted} onClick={()=>setSubmitted(true)}>{submitted?<><Check size={15}/>Tersimpan</>:'Simpan hasil Tenko'}</Button></div>{submitted&&<div role="status" className="rounded-lg bg-[#2E4F6B] px-3 py-2 text-xs text-[#A9BDC9]">Tenko demo tersimpan pada 09 Des 2026, 09:30 WIB. Catatan ini tidak dapat ditimpa.</div>}</div></Panel></div></>
}

function SettingsView({ name }: { name: string }) {
  const checksheet=name.includes('Template')
  const users=name.includes('Role')||name.includes('Pengguna')
  const title=checksheet?'Template Checksheet Tenko':users?'Pengguna & Role':name.includes('Leadtime')?'Standar Leadtime':name
  return <><PageHeader title={title} description="Pengaturan berlaku pada tenant aktif. Setiap perubahan perlu dicatat pada audit log." action={checksheet?'Tambah item':users?'Undang pengguna':'Tambah standar'} onAction={()=>window.alert('Aksi demo belum dihubungkan ke API.')} /><DemoBanner /><div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]"><Panel title={checksheet?'Daftar item pemeriksaan':users?'Pengguna tenant':'Konfigurasi standar'} detail="Perubahan tidak mengubah catatan historis">
    {checksheet?<div className="divide-y divide-[#2E4F6B]">{[['Kondisi kesehatan','YA_TIDAK','Wajib'],['Tekanan darah','ANGKA','Opsional'],['Hasil alkohol','PILIHAN','Wajib'],['Kelayakan kendaraan','YA_TIDAK','Wajib']].map(([label,type,req])=><div key={label} className="flex min-h-14 items-center justify-between gap-3 px-4"><div><b className="block text-xs">{label}</b><span className="mt-1 block text-[10px] text-[#A9BDC9]">Input {type} · {req}</span></div><button className="text-xs text-[#A9BDC9]">Ubah</button></div>)}</div>
      :users?<div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-xs"><thead className="bg-[#16314A] text-[10px] text-[#A9BDC9]"><tr>{['Nama','Email','Role','Status'].map(x=><th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody>{[['Rina Sari','rina@fleetora.demo','Admin klien','Aktif'],['Dimas Putra','dimas@fleetora.demo','Dispatcher','Aktif'],['Adi Nugraha','adi@fleetora.demo','Petugas Tenko','Aktif']].map(r=><tr key={r[0]} className="border-t border-[#2E4F6B]">{r.map((v,i)=><td key={i} className="px-4 py-3">{i===3?<Badge variant="info">{v}</Badge>:v}</td>)}</tr>)}</tbody></table></div>
      :<div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-xs"><thead className="bg-[#16314A] text-[10px] text-[#A9BDC9]"><tr>{['Customer','Rute','Standar','Toleransi','Berlaku mulai'].map(x=><th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody>{[['Toko Melati','Gudang A — Toko Melati','4 jam','15 menit','01 Des 2026'],['PT Samudra Logistik','Gudang A — Pelabuhan','5 jam','20 menit','01 Des 2026']].map(r=><tr key={r[0]} className="border-t border-[#2E4F6B]">{r.map((v,i)=><td key={i} className="px-4 py-4">{i===0?<b>{v}</b>:v}</td>)}</tr>)}</tbody></table></div>}</Panel>
    <Panel title="Panduan perubahan" detail="Kontrol konfigurasi"><div className="space-y-3 p-4 text-[11px] leading-5 text-[#A9BDC9]"><p>Versi konfigurasi saat ini: <b className="text-[#E8EFF3]">v1.4</b></p><p>Perubahan hanya berlaku untuk data dan trip baru setelah tanggal efektif.</p><p>Setiap perubahan menyimpan pelaku, waktu, nilai sebelumnya, dan alasan.</p><Badge variant="warning">Audit log aktif</Badge></div></Panel></div></>
}

function Analytics({ name }: { name: string }) {
  const co2=name.includes('Emisi')
  const eco=name.includes('Eco')
  const title=co2?'Emisi CO₂':eco?'Eco Driving':'Leadtime'
  const metrics=co2?[['Estimasi emisi','1.284 kg'],['Emisi per km','0,82 kg'],['Jarak tercatat','1.566 km']]:eco?[['Total event','128'],['Event per 100 km','8,2'],['Skor eco rata-rata','84']]:[['Trip selesai','248'],['Ontime','86%'],['Delay','34']]
  return <><PageHeader title={title} description={co2?'Estimasi berbasis jarak GPS, konsumsi per kendaraan, dan faktor emisi.':eco?'Ringkasan event smartphone ditampilkan sebagai estimasi.': 'Performa trip terhadap standar customer dan rute.'} /><DemoBanner /><div className="mb-4 flex flex-wrap items-center gap-2"><Button variant="secondary" size="sm"><CalendarDays size={14}/>01–09 Des 2026<ChevronDown size={12}/></Button><Button variant="secondary" size="sm">Semua customer<ChevronDown size={12}/></Button>{eco&&<Badge variant="warning">Estimasi smartphone</Badge>}{co2&&<Badge variant="info">Metode: jarak × konsumsi × faktor emisi</Badge>}</div><div className="mb-4 grid gap-3 sm:grid-cols-3">{metrics.map(([label,value],i)=><motion.div key={label} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*.05}} className="rounded-xl border border-[#2E4F6B] bg-[#16314A] p-4"><span className="text-xs text-[#A9BDC9]">{label}</span><b className="mt-3 block text-2xl tabular-nums">{value}</b><small className="mt-2 block text-[10px] text-[#A9BDC9]">Periode 1–09 Des 2026</small></motion.div>)}</div><div className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]"><Panel title={co2?'Tren estimasi emisi':'Tren performa harian'} detail="Berdasarkan perjalanan selesai"><div className="p-4"><div className="flex h-48 items-end gap-3 border-b border-l border-[#2E4F6B] px-3 pb-0">    {[48,65,56,78,62,88,74,96,81].map((v,i)=><motion.div initial={{height:0}} animate={{height:`${v}%`}} transition={{delay:i*.04,duration:.4}} key={i} className="flex-1 rounded-t-md bg-[#A9BDC9]/80 hover:bg-[#2b4a86]"/> )}</div><div className="mt-2 flex justify-between text-[9px] text-[#A9BDC9]"><span>01 Des</span><span>03 Des</span><span>05 Des</span><span>07 Des</span><span>09 Des</span></div></div></Panel><Panel title={co2?'Faktor perhitungan':'Breakdown kategori'} detail="Ringkasan untuk periode terpilih"><div className="divide-y divide-[#2E4F6B]">{(co2?[['Jarak GPS','1.566 km'],['Konsumsi asumsi','4 km/liter'],['Faktor emisi','2,68 kg/liter']]:eco?[['Pengereman mendadak','42 event'],['Overspeed','38 event'],['Akselerasi berlebih','31 event']]:[['Toko Melati','88% ontime'],['PT Samudra Logistik','76% ontime'],['Pabrik Cikarang','92% ontime']]).map(([a,b])=><div key={a} className="flex justify-between px-4 py-4 text-xs"><span className="text-[#A9BDC9]">{a}</span><b>{b}</b></div>)}</div></Panel></div></>
}

function TenkoDashboard() {
  return <><PageHeader title="Dashboard Tenko" description="Pantau pemeriksaan driver sebelum keberangkatan." action="Input Tenko" onAction={()=>window.dispatchEvent(new CustomEvent('fleetora:navigate',{detail:'Input Tenko'}))}/><DemoBanner/><div className="mb-4 grid gap-3 sm:grid-cols-3">{[['Tenko selesai','42','Hari ini'],['Belum dilakukan','5','3 trip ditahan'],['Hasil abnormal','2','Perlu keputusan supervisor']].map(([a,b,c])=><div key={a} className="rounded-xl border border-[#2E4F6B] bg-[#16314A] p-4"><span className="text-xs text-[#A9BDC9]">{a}</span><b className="mt-2 block text-3xl">{b}</b><small className="mt-1 block text-[10px] text-[#A9BDC9]">{c}</small></div>)}</div><TableView name="Riwayat Tenko" onNavigate={()=>window.dispatchEvent(new CustomEvent('fleetora:navigate',{detail:'Input Tenko'}))}/></>
}

export function FleetoraScreen({ name, onNavigate }: Props) {
  React.useEffect(() => {
    const handler=(event:Event)=>onNavigate((event as CustomEvent<string>).detail)
    window.addEventListener('fleetora:navigate',handler)
    return ()=>window.removeEventListener('fleetora:navigate',handler)
  },[onNavigate])
  if(name==='Liveview') return <Liveview name={name} onNavigate={onNavigate}/>
  if(name==='Journal Trip') return <Journal name={name} onNavigate={onNavigate}/>
  if(name==='Input Tenko') return <TenkoForm/>
  if(name==='Dashboard Tenko') return <TenkoDashboard/>
  if(name==='Leadtime'||name==='Eco Driving'||name==='Emisi CO₂') return <Analytics name={name}/>
  if(name==='Standar Leadtime'||name==='Template Checksheet'||name==='Pengguna & Role'||name==='Pengaturan') return <SettingsView name={name}/>
  if(name==='Riwayat Perjalanan'||name==='Ringkasan Trip'||name==='Riwayat Tenko'||name==='Armada'||name==='Driver') return <TableView name={name} onNavigate={onNavigate}/>
  return <PageHeader title={name} description="Modul operasional Fleetora."/>
}
