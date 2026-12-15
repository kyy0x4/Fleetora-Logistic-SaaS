import { LeadtimeTrendCard } from './leadtime-trend'
import { EcoBreakdownCard } from './eco-breakdown'
import { EcoViolationsCard } from './eco-violations'

export function DashboardAnalytics({ onNavigate }: { onNavigate: (name: string) => void }) {
  return (
    <section className="fleetora-analytics-grid" aria-label="Analitik leadtime dan eco driving">
      <div className="fleetora-analytics-trend">
        <LeadtimeTrendCard onOpen={() => onNavigate('Leadtime')} />
      </div>
      <div className="fleetora-analytics-eco">
        <EcoBreakdownCard onOpen={() => onNavigate('Eco Driving')} />
      </div>
      <div className="fleetora-analytics-violations">
        <EcoViolationsCard onOpen={() => onNavigate('Eco Driving')} />
      </div>
    </section>
  )
}
