import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: ['ClaudeBot', 'Claude-Web', 'anthropic-ai', 'GPTBot', 'CCBot'],
        disallow: '/',
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/filter', '/filter?*'],
      },
    ],
  };
}
