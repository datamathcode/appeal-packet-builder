import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { GridBackground } from '@/components/ui/grid-background'

export default function App() {
  return (
    <GridBackground className="app-grid" size={34} speed={6} direction="diagonal" fade={80}>
      <main
        style={{
          maxWidth: 880,
          margin: '0 auto',
          padding: '32px 24px 72px',
          display: 'grid',
          gap: 22,
        }}
      >
        <header>
          <h1 style={{ margin: '0 0 8px', fontSize: '2rem', letterSpacing: '-0.02em' }}>
            Appeal Packet Builder
          </h1>
          <p style={{ margin: 0, color: 'var(--aui-muted)' }}>
            Rebuild in progress — affectUI components only (issue #23). Synthetic data only.
            Not legal advice.
          </p>
        </header>
        <Card>
          <CardHeader
            title="Section 1 · Case basics"
            description="The first section of the rebuild lands here."
            action={<Badge tone="warning" dot>Rebuilding</Badge>}
          />
          <CardContent>
            <p style={{ margin: 0, color: 'var(--aui-muted)' }}>
              Storage, packet generation, and routing logic are being ported to typed modules
              next; every control in the finished app is an affectUI component.
            </p>
          </CardContent>
        </Card>
      </main>
    </GridBackground>
  )
}