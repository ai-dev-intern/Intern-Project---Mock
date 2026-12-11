import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHead, PageHeader } from '@/components/shared/ui'

import { businessChannels } from '@/constants/businessChannels'

export default function BusinessIntegrations() {
  return (
    <div className="flow">
      <PageHeader title="Connected Platforms" description="Set up your business social channels." />
      <section className="flow" aria-labelledby="business-channels">
        <div className="card-head">
          <div>
            <h2 id="business-channels">Social channels</h2>
            <p>
              Live connections need provider configuration. Open a setup guide to see what each
              channel requires.
            </p>
          </div>
        </div>
        <div className="feature-grid">
          {businessChannels.map(({ name, description, icon: Icon, tone, guide }) => (
            <Card key={name} className="integration-card">
              <div className="integration-top">
                <span className={'icon-tile ' + tone} aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="badge badge-cancelled">Setup required</span>
              </div>
              <CardHead title={name} description={description} />
              <Button variant="outline" asChild>
                <a href={guide} target="_blank" rel="noreferrer" aria-label={name + ' setup guide'}>
                  Setup guide <ArrowUpRight size={15} />
                </a>
              </Button>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
