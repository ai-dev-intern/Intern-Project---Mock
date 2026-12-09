import type {
  Account,
  Analytics,
  Draft,
  Platform,
  Publication,
  Readiness,
  Version,
} from '@/types/content'

export type GenerateRequest = {
  idea: string
  targets: Platform[]
  draft: Draft
  revision: number
  interview?: Record<string, string>
}
export type PublishRequest = {
  draft: Draft
  approved: boolean
  linkedinLimit: number
  scheduledFor?: string
}
export interface ContentService {
  update(draft: Draft): Promise<Draft>
}
export interface AIService {
  generate(input: GenerateRequest): Promise<Partial<Record<Platform, Version>>>
  generateDescription(input: {
    draft: Draft
    platform: Platform
  }): Promise<{ description: string }>
}
export interface HelpService {
  ask(message: string): Promise<{ answer: string }>
}
export interface PlatformService {
  list(): Promise<Account[]>
  connect(id: string): Promise<Account>
  connectWordPress(input: {
    siteUrl: string
    username: string
    applicationPassword: string
  }): Promise<Account>
  disconnect(id: string): Promise<Account>
}
export interface PublishingService {
  approve(input: PublishRequest): Promise<void>
  publish(input: PublishRequest): Promise<Publication[]>
  history(): Promise<Publication[]>
  retry(id: string): Promise<Publication>
}
export interface SchedulingService {
  schedule(input: PublishRequest): Promise<Publication[]>
  cancel(id: string): Promise<Publication>
  processDue(): Promise<void>
}
export interface DraftService {
  list(): Promise<Draft[]>
  save(draft: Draft): Promise<Draft>
  remove(id: string): Promise<void>
  duplicate(id: string): Promise<Draft>
}
export interface AnalyticsService {
  overview(): Promise<Analytics>
}
export interface ReadinessService {
  evaluate(
    platform: Platform,
    version: Version,
    limit: number,
    audience: string,
  ): Promise<Readiness>
}
export interface Services {
  content: ContentService
  ai: AIService
  help: HelpService
  platforms: PlatformService
  publishing: PublishingService
  scheduling: SchedulingService
  drafts: DraftService
  analytics: AnalyticsService
  readiness: ReadinessService
}
export class ServiceError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'REQUEST_FAILED',
  ) {
    super(message)
  }
}
