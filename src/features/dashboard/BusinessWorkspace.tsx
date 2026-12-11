import { ArrowUpRight, Facebook, Instagram, ListTodo, Youtube } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardHead, PageHeader } from '@/components/shared/ui'

const channels = [
  {
    name: 'Facebook',
    description: 'Connect a Facebook Page you manage.',
    icon: Facebook,
    tone: 'tint-blue',
    guide: 'https://developers.facebook.com/docs/pages-api/',
  },
  {
    name: 'Instagram',
    description: 'Connect an Instagram professional account.',
    icon: Instagram,
    tone: 'tint-purple',
    guide: 'https://developers.facebook.com/docs/instagram/platform/instagram-api/',
  },
  {
    name: 'YouTube Shorts',
    description: 'Connect the YouTube channel where you publish Shorts.',
    icon: Youtube,
    tone: 'tint-amber',
    guide: 'https://developers.google.com/youtube/data/guides/authentication',
  },
]

export default function BusinessWorkspace({ connections = false }: { connections?: boolean }) {
  return (
    <div className="flow">
      <PageHeader
        title={connections ? 'Connected Platforms' : 'Business dashboard'}
        description="Set up your social channels and plan your next posts."
      >
        <Button variant="outline" asChild>
          <Link to="/to-do">
            <ListTodo size={17} /> To-do List
          </Link>
        </Button>
      </PageHeader>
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
          {channels.map(({ name, description, icon: Icon, tone, guide }) => (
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
