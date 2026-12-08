import type { Platform } from '@/types/content'

export const platformInfo: Record<Platform, { label: string; color: string; description: string }> =
  {
    linkedin: { label: 'LinkedIn', color: '#2c78bd', description: 'Professional network' },
    reddit: { label: 'Reddit', color: '#f37851', description: 'Community discussion' },
    blog: { label: 'Blog', color: '#8a67ce', description: 'Long-form articles' },
  }
export const blogDestinations = ['WordPress', 'Dev.to', 'Hashnode']
export const communities = ['r/SideProject', 'r/webdev', 'r/Productivity']
export const flairs = ['Discussion', 'Showcase', 'Question', 'Guide']
