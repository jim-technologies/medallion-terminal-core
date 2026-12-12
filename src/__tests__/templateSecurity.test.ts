import { describe, expect, it } from 'vitest'
import {
  DEFAULT_IFRAME_SANDBOX,
  DEFAULT_UNTRUSTED_TEMPLATE_POLICY,
  validateTemplateTrust,
  type TemplateTrustPolicy,
} from '../core/templateSecurity'
import { BASEMAP_PRESETS, BASEMAP_PRESET_IDS } from '../maps/basemaps'
import type { Template } from '../types/template'

const policy: TemplateTrustPolicy = {
  ...DEFAULT_UNTRUSTED_TEMPLATE_POLICY,
  allowedUrlOrigins: ['https://api.example.com'],
  allowedIframeOrigins: ['https://dashboards.example.com'],
  allowedHeaders: ['accept', 'content-type'],
  minRefreshIntervalMs: 5000,
}

describe('validateTemplateTrust', () => {
  it('uses a strict iframe sandbox by default', () => {
    expect(DEFAULT_IFRAME_SANDBOX).toBe('')
  })

  it('accepts allowed source URLs and relative URLs', () => {
    const tpl: Template = {
      widgets: [
        { component: 'metric', source: { url: 'https://api.example.com/metric', refreshIntervalMs: 5000 } },
        { component: 'table', source: { url: '/api/table', headers: { Accept: 'application/json' } } },
      ],
    }
    expect(validateTemplateTrust(tpl, policy)).toEqual([])
  })

  it('rejects URL origins outside the host allow-list', () => {
    const tpl: Template = {
      widgets: [{ component: 'metric', source: { url: 'https://evil.example.net/metric' } }],
    }
    const issues = validateTemplateTrust(tpl, policy)
    expect(issues).toContainEqual({
      path: 'widgets[0].source.url',
      severity: 'error',
      message: 'URL origin https://evil.example.net is not allowed',
    })
  })

  it('rejects sensitive or non-allow-listed request headers', () => {
    const tpl: Template = {
      widgets: [{
        component: 'metric',
        source: {
          url: 'https://api.example.com/metric',
          headers: {
            Authorization: 'Bearer secret',
            'X-Trace-Id': 'abc',
          },
        },
      }],
    }
    const issues = validateTemplateTrust(tpl, policy)
    expect(issues.some(i => i.path === 'widgets[0].source.headers.Authorization')).toBe(true)
    expect(issues.some(i => i.path === 'widgets[0].source.headers.X-Trace-Id')).toBe(true)
  })

  it('rejects polling intervals below the host minimum', () => {
    const tpl: Template = {
      widgets: [{
        component: 'timeseries',
        source: { url: 'https://api.example.com/ticks', refreshIntervalMs: 100 },
      }],
    }
    const issues = validateTemplateTrust(tpl, policy)
    expect(issues).toContainEqual({
      path: 'widgets[0].source.refreshIntervalMs',
      severity: 'error',
      message: 'refreshIntervalMs 100 is below host minimum 5000',
    })
  })

  it('validates iframe URLs and sandbox policy', () => {
    const tpl: Template = {
      widgets: [{
        component: 'iframe',
        source: {
          inline: {
            url: 'https://dashboards.example.com/audit',
          },
        },
      }],
    }
    expect(validateTemplateTrust(tpl, policy)).toEqual([])
  })

  it('rejects iframe sandbox escape tokens', () => {
    const tpl: Template = {
      widgets: [{
        component: 'iframe',
        source: {
          inline: {
            url: 'https://dashboards.example.com/audit',
            sandbox: 'allow-scripts allow-same-origin allow-top-navigation',
          },
        },
      }],
    }
    const issues = validateTemplateTrust(tpl, policy)
    expect(issues.some(i => i.message.includes('allow-top-navigation'))).toBe(true)
    expect(issues.some(i => i.message.includes('allow-scripts and allow-same-origin'))).toBe(true)
  })

  it('uses iframe origins for iframe options.url', () => {
    const tpl: Template = {
      widgets: [{
        component: 'iframe',
        options: {
          url: 'https://dashboards.example.com/audit',
          sandbox: 'allow-scripts',
        },
      }],
    }
    expect(validateTemplateTrust(tpl, policy)).toEqual([])
  })

  it('applies the URL allow-list to geospatial style endpoints', () => {
    const allowed: Template = {
      widgets: [{
        component: 'geo_map',
        options: { style_url: 'https://api.example.com/maps/style.json' },
        source: { inline: { features: [] } },
      }],
    }
    expect(validateTemplateTrust(allowed, policy)).toEqual([])

    const blocked: Template = {
      widgets: [{
        component: 'geo_map',
        options: { style_url: 'https://tiles.example.net/style.json' },
        source: { inline: { features: [] } },
      }],
    }
    expect(validateTemplateTrust(blocked, policy)).toContainEqual({
      path: 'widgets[0].options.style_url',
      severity: 'error',
      message: 'URL origin https://tiles.example.net is not allowed',
    })
  })

  it.each(BASEMAP_PRESET_IDS)('keeps the host trust boundary for %s', id => {
    const { style_url } = BASEMAP_PRESETS[id]
    for (const basemap of [id, { kind: 'preset', preset: id }]) {
      const template: Template = {
        widgets: [{
          component: 'geo_map',
          options: { basemap },
          source: { inline: { features: [] } },
        }],
      }
      const denied = id === 'analytical' ? [] : [{
        path: 'widgets[0].options.basemap',
        severity: 'error',
        message: `basemap preset "${id}" is not allowed by host policy`,
      }]
      expect(validateTemplateTrust(template)).toStrictEqual(denied)
      expect(validateTemplateTrust(template, {
        allowedUrlOrigins: style_url ? [new URL(style_url).origin] : [],
        allowedBasemapPresets: BASEMAP_PRESET_IDS.filter(other => other !== id),
      })).toStrictEqual(denied)
      expect(validateTemplateTrust(template, { allowedBasemapPresets: [id] })).toEqual([])
    }
  })

  it('does not extend preset opt-in to the same URL supplied as a custom style', () => {
    const url = BASEMAP_PRESETS['openfreemap-dark'].style_url
    const template: Template = {
      widgets: [{ component: 'geo_map', options: { basemap: { kind: 'style', url } } }],
    }
    expect(validateTemplateTrust(template, { allowedBasemapPresets: BASEMAP_PRESET_IDS })).toStrictEqual([{
      path: 'widgets[0].options.basemap.url',
      severity: 'error',
      message: 'URL origin https://tiles.openfreemap.org is not allowed',
    }])
  })

  it('validates custom style and raster basemap URLs', () => {
    const allowed: Template = {
      widgets: [
        {
          component: 'geo_map',
          options: {
            basemap: {
              kind: 'style',
              url: 'https://api.example.com/maps/style.json',
            },
          },
          source: { inline: { features: [] } },
        },
        {
          component: 'geo_map',
          options: {
            basemap: {
              kind: 'raster',
              tiles: ['/maps/{z}/{x}/{y}.png'],
            },
          },
          source: { inline: { features: [] } },
        },
      ],
    }
    expect(validateTemplateTrust(allowed, policy)).toEqual([])

    const blocked: Template = {
      widgets: [{
        component: 'geo_map',
        options: {
          basemap: {
            kind: 'raster',
            tiles: [
              'https://api.example.com/maps/{z}/{x}/{y}.png',
              'https://tiles.example.net/{z}/{x}/{y}.png',
            ],
          },
        },
        source: { inline: { features: [] } },
      }],
    }
    expect(validateTemplateTrust(blocked, policy)).toContainEqual({
      path: 'widgets[0].options.basemap.tiles[1]',
      severity: 'error',
      message: 'URL origin https://tiles.example.net is not allowed',
    })
  })

  it('applies the media origin policy to inline originals and thumbnails', () => {
    const allowed: Template = {
      widgets: [{
        component: 'media_gallery',
        source: {
          inline: {
            items: [{
              id: 'photo-1',
              title: 'Photo',
              kind: 'image',
              url: '/media/photo.jpg',
              thumbnail_url: 'https://dashboards.example.com/photo-thumb.jpg',
            }],
          },
        },
      }],
    }
    expect(validateTemplateTrust(allowed, policy)).toEqual([])

    const blocked: Template = {
      widgets: [{
        component: 'media_gallery',
        source: {
          inline: {
            items: [{
              id: 'video-1',
              title: 'Video',
              kind: 'video',
              url: 'https://tracker.example.net/video.mp4',
            }],
          },
        },
      }],
    }
    expect(validateTemplateTrust(blocked, policy)).toContainEqual({
      path: 'widgets[0].media.items[0].url',
      severity: 'error',
      message: 'URL origin https://tracker.example.net is not allowed',
    })
  })

  it('rejects URL origin template substitution', () => {
    const tpl: Template = {
      widgets: [{ component: 'metric', source: { url: 'https://${ctx.host}/metric' } }],
    }
    const issues = validateTemplateTrust(tpl, policy)
    expect(issues).toContainEqual({
      path: 'widgets[0].source.url',
      severity: 'error',
      message: 'URL origin may not contain template substitution',
    })
  })

  it('rejects relative URLs that could become absolute after interpolation', () => {
    const tpl: Template = {
      widgets: [
        { component: 'metric', source: { url: '${ctx.url}' } },
        { component: 'metric', source: { url: 'http${ctx.scheme}://api.example.com/metric' } },
        { component: 'metric', source: { url: '/${ctx.path}' } },
      ],
    }
    const issues = validateTemplateTrust(tpl, policy)
    expect(issues.filter(i => i.message.includes('relative URL template substitution'))).toHaveLength(3)
  })

  it('allows path/query interpolation after a fixed relative delimiter', () => {
    const tpl: Template = {
      widgets: [
        { component: 'metric', source: { url: '/api/${ctx.id}' } },
        { component: 'metric', source: { url: 'api/metric?symbol=${ctx.symbol}' } },
        { component: 'metric', source: { url: '?filter=${ctx.query}' } },
      ],
    }
    expect(validateTemplateTrust(tpl, policy)).toEqual([])
  })
})
