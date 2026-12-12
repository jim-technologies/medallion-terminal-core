import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import type { StyleSpecification } from 'maplibre-gl'
import type * as Public from '../index'
import {
  BASEMAP_PRESETS,
  BASEMAP_PRESET_IDS,
  basemapNetworkUrls,
  basemapStyle,
  isBasemapPresetId,
  normalizeBasemap,
} from '../maps/basemaps'

// Frozen input from Core 2c379b6. Keep this migration control independent of
// generation. A new reviewed preset needs no entry in this fixture.
const originalPresets = {
  analytical: {
    id: 'analytical',
    label: 'Analytical grid',
    provider: 'Built-in',
    description: 'Network-free coordinate grid for private operational overlays.',
    style_url: null,
    network: false,
    self_hostable: true,
  },
  'openfreemap-dark': {
    id: 'openfreemap-dark',
    label: 'OpenFreeMap Dark',
    provider: 'OpenFreeMap',
    description: 'Dark general-purpose OpenStreetMap basemap.',
    style_url: 'https://tiles.openfreemap.org/styles/dark',
    network: true,
    documentation_url: 'https://openfreemap.org/quick_start/',
    self_hostable: true,
  },
  'openfreemap-liberty': {
    id: 'openfreemap-liberty',
    label: 'OpenFreeMap Liberty',
    provider: 'OpenFreeMap',
    description: 'Balanced general-purpose OpenStreetMap basemap.',
    style_url: 'https://tiles.openfreemap.org/styles/liberty',
    network: true,
    documentation_url: 'https://openfreemap.org/quick_start/',
    self_hostable: true,
  },
  'openfreemap-positron': {
    id: 'openfreemap-positron',
    label: 'OpenFreeMap Positron',
    provider: 'OpenFreeMap',
    description: 'Low-contrast light basemap for data-heavy overlays.',
    style_url: 'https://tiles.openfreemap.org/styles/positron',
    network: true,
    documentation_url: 'https://openfreemap.org/quick_start/',
    self_hostable: true,
  },
  'versatiles-eclipse': {
    id: 'versatiles-eclipse',
    label: 'VersaTiles Eclipse',
    provider: 'VersaTiles',
    description: 'Dark OpenStreetMap basemap from the VersaTiles public stack.',
    style_url: 'https://tiles.versatiles.org/assets/styles/eclipse/style.json',
    network: true,
    documentation_url: 'https://docs.versatiles.org/guides/use_tiles_versatiles_org',
    self_hostable: true,
  },
  'versatiles-graybeard': {
    id: 'versatiles-graybeard',
    label: 'VersaTiles Graybeard',
    provider: 'VersaTiles',
    description: 'Neutral grayscale OpenStreetMap basemap for dense overlays.',
    style_url: 'https://tiles.versatiles.org/assets/styles/graybeard/style.json',
    network: true,
    documentation_url: 'https://docs.versatiles.org/guides/use_tiles_versatiles_org',
    self_hostable: true,
  },
} as const

describe('original basemap compatibility', () => {
  type OriginalId = keyof typeof originalPresets

  it('preserves every field and the relative order of the original presets', () => {
    expect(BASEMAP_PRESET_IDS.filter(id => Object.prototype.hasOwnProperty.call(originalPresets, id)))
      .toEqual(Object.keys(originalPresets))
    for (const row of Object.values(originalPresets)) {
      expect(BASEMAP_PRESETS[row.id]).toStrictEqual(row)
    }
  })

  it('retains the literal types and configuration contract exported by the package', () => {
    type Id = Public.BasemapPresetId
    expectTypeOf<Pick<typeof Public.BASEMAP_PRESETS, OriginalId>>().toEqualTypeOf<typeof originalPresets>()
    expectTypeOf<Id>().toEqualTypeOf<keyof typeof Public.BASEMAP_PRESETS>()
    expectTypeOf<Id>().not.toEqualTypeOf<string>()
    expectTypeOf<typeof Public.BASEMAP_PRESET_IDS>().toEqualTypeOf<readonly Id[]>()
    expectTypeOf<Public.TemplateTrustPolicy['allowedBasemapPresets']>().toEqualTypeOf<readonly Id[] | undefined>()
    expectTypeOf<Public.BasemapPresetDefinition>().toEqualTypeOf<{
      id: string
      label: string
      provider: string
      description: string
      style_url: string | null
      network: boolean
      documentation_url?: string
      self_hostable: boolean
    }>()
    expectTypeOf<Public.PresetBasemapConfig>().toEqualTypeOf<{ kind: 'preset', preset: Id }>()
    expectTypeOf<Public.StyleBasemapConfig>().toEqualTypeOf<{ kind: 'style', url: string }>()
    expectTypeOf<Public.RasterBasemapConfig>().toEqualTypeOf<{
      kind: 'raster'
      tiles: string | string[]
      attribution?: string
      tile_size?: 256 | 512
      min_zoom?: number
      max_zoom?: number
      scheme?: 'xyz' | 'tms'
    }>()
    expectTypeOf<Public.BasemapConfig>().toEqualTypeOf<
      Id | Public.PresetBasemapConfig | Public.StyleBasemapConfig | Public.RasterBasemapConfig
    >()
    interface Base {
      id: string
      provider: string
      cache_key: string
      preset?: Id
    }
    interface Analytical extends Base {
      kind: 'analytical'
      network: false
    }
    interface Style extends Base {
      kind: 'style'
      network: true
      style_url: string
    }
    interface Raster extends Base {
      kind: 'raster'
      network: true
      tiles: string[]
      attribution?: string
      tile_size: 256 | 512
      min_zoom: number
      max_zoom: number
      scheme: 'xyz' | 'tms'
    }
    expectTypeOf<Public.NormalizedAnalyticalBasemap>().toEqualTypeOf<Analytical>()
    expectTypeOf<Public.NormalizedStyleBasemap>().toEqualTypeOf<Style>()
    expectTypeOf<Public.NormalizedRasterBasemap>().toEqualTypeOf<Raster>()
    expectTypeOf<Public.NormalizedBasemap>().toEqualTypeOf<Analytical | Style | Raster>()
    expectTypeOf<Public.MapLibreBasemapStyle>().toEqualTypeOf<string | StyleSpecification>()
    expectTypeOf<typeof Public.isBasemapPresetId>().toEqualTypeOf<(value: string) => value is Id>()
    expectTypeOf<typeof Public.basemapNetworkUrls>().toEqualTypeOf<(basemap: Public.NormalizedBasemap) => string[]>()
    expectTypeOf<typeof Public.basemapStyle>().toEqualTypeOf<
      (basemap: Public.NormalizedBasemap, backgroundColor?: string) => Public.MapLibreBasemapStyle
    >()
    expectTypeOf<typeof Public.normalizeBasemap>().toEqualTypeOf<
      (config?: unknown, legacyStyleUrl?: unknown) => Public.NormalizedBasemap
    >()
  })

  it.each(Object.values(originalPresets))('resolves both forms of $id', row => {
    const { id, provider, network, style_url } = row
    const expected = {
      id, provider, network, preset: id, cache_key: `preset:${id}`,
      ...(network ? { kind: 'style', style_url } : { kind: 'analytical' }),
    }
    for (const config of [id, { kind: 'preset', preset: id }]) {
      const resolved = normalizeBasemap(config)
      expect(resolved).toStrictEqual(expected)
      expect(basemapNetworkUrls(resolved)).toEqual(style_url ? [style_url] : [])
      if (style_url) expect(basemapStyle(resolved)).toBe(style_url)
      else expect(resolved).toStrictEqual(normalizeBasemap())
    }
  })
})

describe('basemap normalization', () => {
  it('defaults to a network-free analytical map', () => {
    const basemap = normalizeBasemap()
    expect(basemapNetworkUrls(basemap)).toEqual([])
    for (const color of [undefined, '#010203']) {
      expect(basemapStyle(basemap, color)).toStrictEqual({
        version: 8,
        sources: {},
        layers: [{
          id: 'mtc-background',
          type: 'background',
          paint: { 'background-color': color ?? '#0b0f13' },
        }],
      })
    }
  })

  it('discovers all curated presets in order and excludes inherited names', () => {
    expect(BASEMAP_PRESET_IDS).toEqual(Object.keys(BASEMAP_PRESETS))
    expect(Object.isFrozen(BASEMAP_PRESET_IDS)).toBe(true)
    for (const id of BASEMAP_PRESET_IDS) {
      const definition = BASEMAP_PRESETS[id]
      expect(isBasemapPresetId(id)).toBe(true)
      expect(definition.id).toBe(id)
      expect(definition.self_hostable).toBe(true)
      const basemap = normalizeBasemap(id)
      expect(basemap.preset).toBe(id)
      expect(basemap.network).toBe(definition.network)
      expect(basemapNetworkUrls(basemap)).toEqual(
        definition.style_url ? [definition.style_url] : [],
      )
    }
    for (const id of ['__proto__', 'constructor', 'toString']) {
      expect(isBasemapPresetId(id)).toBe(false)
    }
  })

  it('normalizes custom and legacy style URLs to the same contract', () => {
    const url = 'https://maps.example.com/style.json'
    const expected = {
      kind: 'style', provider: 'custom', network: true,
      style_url: url, cache_key: `style:${url}`,
    }
    const canonical = normalizeBasemap({ kind: 'style', url: ` ${url} ` })
    const legacy = normalizeBasemap(undefined, ` ${url} `)
    expect(canonical).toStrictEqual({ ...expected, id: 'custom-style' })
    expect(legacy).toStrictEqual({ ...expected, id: 'legacy-style' })
    expect(basemapStyle(canonical)).toBe(url)
  })

  it('retains the XYZ defaults for a single raster URL', () => {
    const tile = '/tiles/{z}/{x}/{y}.png'
    expect(normalizeBasemap({ kind: 'raster', tiles: tile })).toStrictEqual({
      id: 'custom-raster', kind: 'raster', provider: 'custom', network: true,
      tiles: [tile], tile_size: 256, min_zoom: 0, max_zoom: 22, scheme: 'xyz',
      cache_key: JSON.stringify(['raster', [tile], '', 256, 0, 22, 'xyz']),
    })
  })

  it('preserves TMS tile order, credits and style', () => {
    const tiles = [
      'https://a.maps.example.com/{z}/{x}/{y}.png',
      'https://b.maps.example.com/{z}/{x}/{y}.png',
    ]
    const attribution = '© Example Maps'
    const basemap = normalizeBasemap({
      kind: 'raster', tiles, attribution: ` ${attribution} `,
      tile_size: 512, min_zoom: 2, max_zoom: 18, scheme: 'tms',
    })

    expect(basemap).toStrictEqual({
      id: 'custom-raster', kind: 'raster', provider: 'custom', network: true,
      tiles, attribution, tile_size: 512, min_zoom: 2, max_zoom: 18, scheme: 'tms',
      cache_key: JSON.stringify(['raster', tiles, attribution, 512, 2, 18, 'tms']),
    })
    expect(basemapNetworkUrls(basemap)).toEqual(tiles)
    expect(basemapStyle(basemap)).toStrictEqual({
      version: 8,
      sources: {
        'mtc-basemap-raster': {
          type: 'raster', tiles, tileSize: 512, minzoom: 2, maxzoom: 18, scheme: 'tms', attribution,
        },
      },
      layers: [
        { id: 'mtc-background', type: 'background', paint: { 'background-color': '#0b0f13' } },
        {
          id: 'mtc-basemap-raster',
          type: 'raster',
          source: 'mtc-basemap-raster',
          minzoom: 2,
          maxzoom: 18,
        },
      ],
    })
  })

  const raster = { kind: 'raster', tiles: '/tiles/{z}/{x}/{y}.png' }
  const unknown = `unknown basemap preset "unknown-provider"; expected one of ${BASEMAP_PRESET_IDS.join(', ')}`
  it.each([
    ['unknown-provider', unknown],
    [{ kind: 'preset', preset: 'unknown-provider' }, unknown],
    [false, 'geo_map options.basemap must be a preset name or basemap configuration object'],
    [{ kind: 'bad' }, 'unknown basemap kind "bad"; expected "preset", "style", or "raster"'],
    [{ kind: 'style', url: '' }, 'style basemap url must be a non-empty string'],
    [{ ...raster, tiles: [] }, 'raster basemap tiles must be a non-empty URL string or string array'],
    [{ ...raster, tile_size: 1024 }, 'raster basemap tile_size must be 256 or 512'],
    [{ ...raster, min_zoom: -1 }, 'raster basemap min_zoom must be an integer from 0 to 24'],
    [{ ...raster, max_zoom: 25 }, 'raster basemap max_zoom must be an integer from 0 to 24'],
    [{ ...raster, min_zoom: 12, max_zoom: 4 }, 'raster basemap min_zoom must be less than or equal to max_zoom'],
    [{ ...raster, scheme: 'bad' }, 'raster basemap scheme must be "xyz" or "tms"'],
    [{ ...raster, attribution: 3 }, 'raster basemap attribution must be a string'],
  ] as const)('preserves the rejection for %j', (config, message) => {
    expect(() => normalizeBasemap(config)).toThrow(new Error(message))
  })
})

// Replace only the generated data module. The production resolver, ID
// discovery, template validator and trust policy all read the same snapshot.
it('discovers a seventh preset supplied only by the snapshot', async () => {
  const id = 'fixture-night'
  const style_url = 'https://tiles.example.test/styles/night'
  vi.resetModules()
  vi.doMock('../maps/registry.generated', () => ({
    registry: {
      ...BASEMAP_PRESETS,
      [id]: {
        id, label: 'Fixture Night', provider: 'Fixture', description: 'Synthetic style.',
        style_url, network: true, self_hostable: true,
      },
    },
  }))
  try {
    const maps = await import('../maps/basemaps')
    expect(maps.normalizeBasemap(id)).toStrictEqual({
      id, kind: 'style', provider: 'Fixture', network: true, style_url,
      cache_key: `preset:${id}`, preset: id,
    })
    expect(maps.BASEMAP_PRESET_IDS).toContain(id)
    const { validateTemplate } = await import('../core/validateTemplate')
    const { validateTemplateTrust } = await import('../core/templateSecurity')
    const template = { widgets: [{ component: 'geo_map', options: { basemap: id } }] }
    expect(validateTemplate(template)).toEqual([])
    expect(validateTemplateTrust(template)).toHaveLength(1)
    if (!maps.isBasemapPresetId(id)) throw Error('fixture missing from preset IDs')
    expect(validateTemplateTrust(template, { allowedBasemapPresets: [id] })).toEqual([])
  } finally {
    vi.doUnmock('../maps/registry.generated')
    vi.resetModules()
  }
})
