import { Facebook, Instagram, Youtube } from 'lucide-react'
import type { BusinessPlatform } from '@/types/content'

export const businessChannels = [
  {
    id: 'facebook',
    name: 'Facebook',
    bodyLabel: 'Post text',
    description: 'Connect a Facebook Page you manage.',
    icon: Facebook,
    tone: 'tint-blue',
    color: '#1877f2',
    guide: 'https://developers.facebook.com/docs/pages-api/',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    bodyLabel: 'Caption',
    description: 'Connect an Instagram professional account.',
    icon: Instagram,
    tone: 'tint-purple',
    color: '#b82b79',
    guide: 'https://developers.facebook.com/docs/instagram/platform/instagram-api/',
  },
  {
    id: 'youtube-shorts',
    name: 'YouTube Shorts',
    bodyLabel: 'Description',
    description: 'Connect the YouTube channel where you publish Shorts.',
    icon: Youtube,
    tone: 'tint-amber',
    color: '#e02934',
    guide: 'https://developers.google.com/youtube/data/guides/authentication',
  },
] satisfies {
  id: BusinessPlatform
  name: string
  description: string
  bodyLabel: string
  icon: typeof Facebook
  tone: string
  color: string
  guide: string
}[]

export function isBusinessPlatform(platform: string) {
  return businessChannels.some(({ id }) => id === platform)
}
