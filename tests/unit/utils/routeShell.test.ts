import { describe, expect, it } from 'vitest'
import {
  INITIAL_LAST_APP_ROUTE,
  activeBarItem,
  barVisible,
  embedTitle,
  isBottomBarRoute,
  isEmbedRoute,
  nextLastAppRoute,
  shouldRecordAppRoute,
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

describe('shouldRecordAppRoute', () => {
  it('records a navigation that did not fail', () => {
    expect(shouldRecordAppRoute(undefined)).toBe(true)
    expect(shouldRecordAppRoute(null)).toBe(true)
  })

  it('does not record an aborted or failed navigation', () => {
    expect(shouldRecordAppRoute({ type: 4 })).toBe(false)
    expect(shouldRecordAppRoute(new Error('Navigation aborted'))).toBe(false)
  })
})

describe('isBottomBarRoute', () => {
  it('accepts only bottomBar === true', () => {
    expect(isBottomBarRoute({ bottomBar: true })).toBe(true)
  })

  it('defaults to false', () => {
    expect(isBottomBarRoute({})).toBe(false)
    expect(isBottomBarRoute(undefined)).toBe(false)
    expect(isBottomBarRoute(null)).toBe(false)
    expect(isBottomBarRoute({ bottomBar: 'true' })).toBe(false)
    expect(isBottomBarRoute({ bottomBar: 1 })).toBe(false)
    expect(isBottomBarRoute({ allowFullscreen: true })).toBe(false)
  })
})

describe('activeBarItem', () => {
  it.each([
    ['/', 'inicio'],
    ['/donations', 'doacoes'],
    ['/donations/pending', 'doacoes'],
    ['/donations/rejected', 'doacoes'],
    ['/donations/mine/1', 'doacoes'],
    ['/achievements', 'conquistas'],
    ['/account', 'conta'],
    ['/account/delete', 'conta'],
  ] as const)('maps %s to %s', (path, expected) => {
    expect(activeBarItem(path)).toBe(expected)
  })

  it.each([
    '/events',
    '/competitions',
    '/jogos',
    '/where',
    '/can-donate',
    '/hemarcio',
    '/ask-for-help',
    '/institutions',
    '/support',
    '/donationsomething',
    '',
  ])('has no bar item for %s', (path) => {
    expect(activeBarItem(path)).toBeNull()
  })
})

describe('barVisible', () => {
  const cases: Array<[boolean, boolean, boolean, boolean]> = []
  for (const bottomBar of [true, false]) {
    for (const loggedIn of [true, false]) {
      for (const keyboardOpen of [true, false]) {
        cases.push([
          bottomBar,
          loggedIn,
          keyboardOpen,
          bottomBar && loggedIn && !keyboardOpen,
        ])
      }
    }
  }

  it.each(cases)(
    'bottomBar=%s loggedIn=%s keyboardOpen=%s -> %s',
    (bottomBar, loggedIn, keyboardOpen, expected) => {
      expect(
        barVisible({
          meta: { bottomBar },
          loggedIn,
          keyboardOpen,
        })
      ).toBe(expected)
    }
  )

  it('hides when the route has no meta', () => {
    expect(barVisible({ meta: undefined, loggedIn: true })).toBe(false)
  })
})
