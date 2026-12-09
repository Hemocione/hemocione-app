import { describe, expect, it } from 'vitest'
import {
  INITIAL_LAST_APP_ROUTE,
  embedTitle,
  isEmbedRoute,
  nextLastAppRoute,
} from '~/utils/routeShell'

describe('isEmbedRoute', () => {
  it('accepts only allowFullscreen === true', () => {
    expect(isEmbedRoute({ allowFullscreen: true })).toBe(true)
  })

  it('rejects a missing flag', () => {
    expect(isEmbedRoute({})).toBe(false)
    expect(isEmbedRoute(undefined)).toBe(false)
    expect(isEmbedRoute(null)).toBe(false)
  })

  it('rejects a truthy value that is not the boolean true', () => {
    expect(isEmbedRoute({ allowFullscreen: 'true' })).toBe(false)
    expect(isEmbedRoute({ allowFullscreen: 1 })).toBe(false)
  })
})

describe('embedTitle', () => {
  const titles: Array<[string, string]> = [
    ['/events', 'Eventos'],
    ['/competitions', 'Copas Hemocione'],
    ['/jogos', 'Jogos'],
    ['/where', 'Onde Doar'],
    ['/can-donate', 'Posso Doar?'],
    ['/hemarcio', 'Hemárcio'],
    ['/ask-for-help', 'Pedir Ajuda'],
    ['/institutions', 'Instituições'],
    ['/test', 'Teste'],
  ]

  it.each(titles)('names %s', (path, title) => {
    expect(embedTitle(path)).toBe(title)
  })

  it('matches nested paths by prefix', () => {
    expect(embedTitle('/events/123')).toBe('Eventos')
    expect(embedTitle('/institutions/abc/def')).toBe('Instituições')
  })

  it('does not match a prefix in the middle of another segment', () => {
    expect(embedTitle('/eventsomething')).toBe('Hemocione')
    expect(embedTitle('/testing')).toBe('Hemocione')
  })

  it('falls back to the app name for a native route', () => {
    expect(embedTitle('/donations')).toBe('Hemocione')
    expect(embedTitle('/')).toBe('Hemocione')
    expect(embedTitle('')).toBe('Hemocione')
  })
})

describe('nextLastAppRoute', () => {
  it('starts at the root path', () => {
    expect(INITIAL_LAST_APP_ROUTE).toBe('/')
  })

  it('keeps the previous route when the next one is an embed', () => {
    expect(
      nextLastAppRoute('/donations?x=1', {
        fullPath: '/events/123',
        meta: { allowFullscreen: true },
      })
    ).toBe('/donations?x=1')
  })

  it('updates on a native route', () => {
    expect(
      nextLastAppRoute('/donations', {
        fullPath: '/achievements',
        meta: {},
      })
    ).toBe('/achievements')
  })

  it('keeps the query string and the hash of the native route', () => {
    expect(
      nextLastAppRoute('/', {
        fullPath: '/donations?tab=pending&page=2',
        meta: {},
      })
    ).toBe('/donations?tab=pending&page=2')
  })

  it('treats a route without meta as native', () => {
    expect(
      nextLastAppRoute('/support', {
        fullPath: '/test',
      })
    ).toBe('/test')
  })
})
