import { Link, useLocation } from 'react-router'
import { PageHeader } from '@/components/shared/ui'
import { config } from '@/app/config'

const pages = {
  '/about-us': {
    title: 'About Us',
    description: `A little about ${config.name}.`,
    sections: [
      {
        title: 'Create and manage content in one place',
        paragraphs: [
          `${config.name} helps creators plan, draft, refine, and organize content for their publishing workflow.`,
          'Use the workspace to manage drafts, ideas, connected platforms, and publishing activity.',
        ],
      },
    ],
  },
  '/contact-us': {
    title: 'Contact Us',
    description: 'Find the best way to get help with your workspace.',
    sections: [
      {
        title: 'Get support',
        paragraphs: [
          'Open the Help widget in the lower right corner of the screen to ask a question. Include the page you were using and what happened so the issue is easier to investigate.',
          'For account or publishing issues, avoid sharing passwords, access tokens, or other secret credentials in a support message.',
        ],
      },
    ],
  },
  '/help': {
    title: 'Help',
    description: 'Quick guidance for using the content workspace.',
    sections: [
      {
        title: 'Getting started',
        paragraphs: [
          'Create a post to draft content, save unfinished work in Drafts, and use the Calendar or Publishing History to review publishing activity when those features are enabled.',
          'Visit Connected Platforms to review available publishing integrations. Some integrations may be in preview or demonstration mode.',
          'For a specific question, open the Help widget in the lower right corner.',
        ],
      },
    ],
  },
  '/terms-and-conditions': {
    title: 'Terms and Conditions',
    description: `Guidelines for using ${config.name}.`,
    sections: [
      {
        title: 'Use of the service',
        paragraphs: [
          `Use ${config.name} lawfully and only with accounts and content you are authorized to manage. You are responsible for reviewing generated or edited content before publishing it.`,
          'You are responsible for complying with the terms and policies of any third-party platform you connect, and for the content and timing of posts published through your accounts.',
        ],
      },
      {
        title: 'Availability and changes',
        paragraphs: [
          'Features and integrations may change or be unavailable. Keep your own copies of important content and review scheduled posts before they publish.',
          'These terms are general product guidance. The service owner should review and adapt them for the applicable organization and jurisdiction before public launch.',
        ],
      },
    ],
  },
  '/privacy-policy': {
    title: 'Privacy Policy',
    description: `How information may be handled when you use ${config.name}.`,
    sections: [
      {
        title: 'Information used by the workspace',
        paragraphs: [
          'The workspace may process account details, drafts, ideas, publishing history, and information needed to connect third-party platforms. The specific information stored depends on the features enabled and the services configured by the operator.',
          'Connected platform data is used to provide the integration features you choose to use. Review the permissions requested by each platform before connecting an account.',
        ],
      },
      {
        title: 'Your choices and questions',
        paragraphs: [
          'You can disconnect integrations you no longer want to use. For questions about access, deletion, retention, or the systems hosting your information, contact the operator using the Help widget.',
          'This overview is a starting point and should be completed by the service owner with accurate hosting, retention, contact, and jurisdiction details before public launch.',
        ],
      },
    ],
  },
} as const

export default function InfoPage() {
  const { pathname } = useLocation()
  const page = pages[pathname as keyof typeof pages]
  if (!page) return null

  return (
    <div className="info-page">
      <PageHeader title={page.title} description={page.description} />
      <div className="info-sections">
        {page.sections.map((section) => (
          <section className="card info-card" key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
      </div>
      <Link className="info-back-link" to="/">Back to workspace</Link>
    </div>
  )
}
