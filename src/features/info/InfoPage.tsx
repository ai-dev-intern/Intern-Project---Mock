import { Link, useLocation } from 'react-router'
import { PageHeader } from '@/components/shared/ui'
import { config } from '@/app/config'

const pages = {
  '/about-us': {
    title: 'About Us',
    description: `One workspace for planning, creating, and managing your publishing workflow.`,
    sections: [
      {
        title: 'What we do',
        paragraphs: [
          `${config.name} brings the everyday work of content publishing into one workspace. Capture ideas, draft posts, refine versions for different channels, and keep track of what is ready to publish.`,
          'The workspace is designed to make the process easier to follow, from the first idea through review and publishing activity.',
        ],
      },
      {
        title: 'How the workspace helps',
        paragraphs: [
          'Use the To-do List to collect topics, Drafts to keep work in progress, and the content editor to prepare posts. Connected Platforms and Publishing History help you review destinations and activity.',
          'Available features depend on how this installation is configured. Some integrations may run in demonstration or preview mode.',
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
          'Open the Help widget in the lower right corner to ask a question. Describe what you were trying to do, which page you were on, and what happened. Include the exact error text when available.',
          'For publishing problems, include the destination platform and whether the post was a draft, scheduled, or already submitted. Do not include passwords, access tokens, application passwords, or other secret credentials.',
        ],
      },
      {
        title: 'Before contacting support',
        paragraphs: [
          'Check Connected Platforms to confirm the destination is connected, then review Publishing History for the status and any reported error. If the issue continues, send those non-sensitive details through the Help widget.',
          'Support availability and response times are set by the operator of this workspace.',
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
          'Start in Create Post to write or refine content. Save unfinished work as a draft, then return to Drafts to continue editing. Use the To-do List to keep a list of topics to work on later.',
          'Before publishing, select the destination and review the final content. Check Connected Platforms for connection status and Publishing History for submission results. Calendar and scheduling options appear when enabled.',
        ],
      },
      {
        title: 'If something goes wrong',
        paragraphs: [
          'Open Publishing History and read the status and error details. Confirm the connected account is still authorized and that the destination accepts the content you are trying to publish. Avoid retrying if the platform may already have accepted the post; first check the destination itself.',
          'Some features may be in preview or demonstration mode and may not publish to a live account. For help, open the widget in the lower right and share the page, destination, and non-sensitive error details.',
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
          `Use ${config.name} lawfully and only with accounts and content you are authorized to manage. Keep your sign-in details secure and tell the workspace operator if you believe your account has been used without permission.`,
          'You retain responsibility for the content you create, upload, schedule, or publish. Review drafts, generated suggestions, links, claims, and media before use; the workspace does not guarantee that content is accurate, original, suitable, or compliant with your obligations.',
        ],
      },
      {
        title: 'Connected services and publishing',
        paragraphs: [
          'When you connect a third-party platform, you authorize the workspace to use the permissions you grant to provide the integration. The platform may apply its own terms, limits, review processes, and privacy practices.',
          'You are responsible for selecting the destination and checking scheduled posts. Delivery can be delayed, rejected, duplicated, or interrupted by network, account, or third-party service issues. Verify important posts on the destination platform.',
        ],
      },
      {
        title: 'Availability and changes to these terms',
        paragraphs: [
          'Features may change, be limited, or become unavailable. Keep copies of important material and do not rely on the service as your only archive. The operator may update these terms and should publish the effective date and a way to contact them.',
          'This is starter copy for the product. The service owner must add the legal entity, governing jurisdiction, dispute process, warranty and liability terms, and any other terms required for the service before public launch.',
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
          'Depending on the installation and features you use, the workspace may process your sign-in details and profile name, drafts and post tasks, publishing history, and information needed to connect a platform account. Do not put sensitive personal information into post drafts unless it is needed.',
          'When you use optional AI or publishing integrations, relevant prompts, content, or account data may be sent to the configured provider to complete that action. Review the provider and its terms before using the feature; the operator should list the actual providers here.',
        ],
      },
      {
        title: 'Storage, sharing, and your choices',
        paragraphs: [
          'Information may be stored by the hosting and service providers configured by the operator, and shared with a platform when you choose to connect or publish to it. Disconnecting an integration stops future use through that connection but may not remove data already held by the third-party platform.',
          'Ask the workspace operator about access, correction, export, or deletion of your information. The operator must specify retention periods, security practices, data-hosting locations, privacy contact details, and any rights that apply in your location.',
        ],
      },
      {
        title: 'Policy updates',
        paragraphs: [
          'The operator should update this page when the service or its data practices change and show the date the policy takes effect.',
          'This is a product-specific starting draft, not a complete legal privacy notice. The service owner must verify it against the actual data flows, providers, retention settings, and applicable laws before public launch.',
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
