import { describe, expect, it } from 'vitest'
import { sheetItems } from '~/utils/sheetItems'

const allRoutes = (input = {}) =>
  sheetItems(input).flatMap((group) =>
    group.items.filter((item) => item.kind === 'route').map((item) => item.to)
  )

describe('sheetItems', () => {
  it('always has the three groups in order when donations exist', () => {
    const groups = sheetItems({ pendingCount: 1, rejectedCount: 1 })
    expect(groups.map((group) => group.id)).toEqual([
      'services',
      'donations',
      'account',
    ])
    expect(groups.map((group) => group.title)).toEqual([
      'Serviços',
      'Doações',
      'Conta',
    ])
  })

  it('omits the donations group when there is nothing to review', () => {
    const groups = sheetItems({ pendingCount: 0, rejectedCount: 0 })
    expect(groups.map((group) => group.id)).toEqual(['services', 'account'])
  })

  it('keeps every service destination in order', () => {
    expect(sheetItems().find((group) => group.id === 'services')!.items).toEqual([
      expect.objectContaining({ id: 'events', label: 'Eventos', to: '/events' }),
      expect.objectContaining({
        id: 'competitions',
        label: 'Copas Hemocione',
        to: '/competitions',
      }),
      expect.objectContaining({ id: 'jogos', label: 'Jogos', to: '/jogos' }),
      expect.objectContaining({ id: 'where', label: 'Onde Doar', to: '/where' }),
      expect.objectContaining({
        id: 'can-donate',
        label: 'Posso Doar?',
        to: '/can-donate',
      }),
      expect.objectContaining({
        id: 'hemarcio',
        label: 'Hemárcio',
        to: '/hemarcio',
      }),
      expect.objectContaining({
        id: 'ask-for-help',
        label: 'Pedir Ajuda',
        to: '/ask-for-help',
      }),
    ])
  })

  it('adds institutions only for institution roles', () => {
    const withoutRole = allRoutes()
    const withRole = allRoutes({ hasInstitutionRole: true })

    expect(withoutRole).not.toContain('/institutions')
    expect(withRole).toContain('/institutions')
    expect(withRole.length).toBe(withoutRole.length + 1)
    expect(
      sheetItems({ hasInstitutionRole: true }).find(
        (group) => group.id === 'services'
      )!.items.slice(-1)[0]
    ).toMatchObject({ id: 'institutions', to: '/institutions' })
  })

  it('shows pending confirmations only when the count is above zero', () => {
    const groups = sheetItems({ pendingCount: 2 })
    expect(groups.find((group) => group.id === 'donations')!.items).toEqual([
      expect.objectContaining({
        id: 'donations-pending',
        label: 'Confirmações pendentes',
        to: '/donations/pending',
      }),
    ])
  })

  it('shows rejected donations only when the count is above zero', () => {
    const groups = sheetItems({ rejectedCount: 1 })
    expect(groups.find((group) => group.id === 'donations')!.items).toEqual([
      expect.objectContaining({
        id: 'donations-rejected',
        label: 'Doações rejeitadas',
        to: '/donations/rejected',
      }),
    ])
  })

  it('orders pending before rejected and keeps both counts independent', () => {
    expect(
      sheetItems({ pendingCount: 3, rejectedCount: 4 })
        .find((group) => group.id === 'donations')!
        .items.map((item) => item.id)
    ).toEqual(['donations-pending', 'donations-rejected'])
  })

  it('always ends with support and logout', () => {
    const account = sheetItems().find((group) => group.id === 'account')!
    expect(account.items).toEqual([
      expect.objectContaining({
        id: 'support-us',
        kind: 'external',
        url: 'https://apoie.hemocione.com.br',
      }),
      expect.objectContaining({ id: 'logout', kind: 'action' }),
    ])
  })
})
