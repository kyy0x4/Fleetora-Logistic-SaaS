import { Reveal } from '@/components/ui/reveal'
import { LeadtimeTrendCard } from './leadtime-trend'
import { EcoBreakdownCard } from './eco-breakdown'
import { EcoViolationsCard } from './eco-violations'

export function DashboardAnalytics({ onNavigate }: { onNavigate: (name: string) => void }) {
  return (
    <section className="fleetora-analytics-grid" aria-label="Analitik leadtime dan eco driving">
      <Reveal index={5} className="fleetora-analytics-trend">
        <LeadtimeTrendCard onOpen={() => onNavigate('Leadtime')} />
      </Reveal>
      <Reveal index={6} className="fleetora-analytics-eco">
        <EcoBreakdownCard onOpen={() => onNavigate('Eco Driving')} />
      </Reveal>
      <Reveal index={7} className="fleetora-analytics-violations">
        <EcoViolationsCard onOpen={() => onNavigate('Eco Driving')} />
      </Reveal>
    </section>
  )
}
