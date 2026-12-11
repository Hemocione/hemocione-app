import { describe, expect, it } from 'vitest'

// The calendar rules only make sense in one zone, so the zone is pinned before any Date is built.
process.env.TZ = 'America/Sao_Paulo'

import {
  calendarDay,
  confirmedLastDonation,
  daysSince,
  formatFullDate,
  formatLongDate,
  homeStatusView,
  newestDonation,
  pendingNewerThanConfirmed,
  stripTrailingEmoji,
  summaryValues,
  unseenItemsText,
} from '~/utils/homeStatus'

describe('fuso do teste', () => {
  it('roda em America/Sao_Paulo (UTC-3, sem horário de verão)', () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const offset = new Date(2026, 11, 1).getTimezoneOffset()
    console.info(`fuso do teste: ${zone}, deslocamento ${offset} min`)
    expect(zone).toBe('America/Sao_Paulo')
    expect(offset).toBe(180)
  })
})

describe('calendarDay', () => {
  it.each([
    '2026-12-01',
    '2026-12-01T15:00:00.000Z',
    '2026-12-01T00:00:00.000Z',
  ])('lê %s como 1 de dezembro de 2026', (donationDate) => {
    expect(calendarDay(donationDate)).toEqual({ year: 2026, month: 12, day: 1 })
  })

  it('usa o calendário local quando a string não começa por AAAA-MM-DD', () => {
    expect(calendarDay('Tue Dec 01 2026 12:00:00 GMT-0300')).toEqual({
      year: 2026,
      month: 12,
      day: 1,
    })
  })

  it('devolve null para texto sem data', () => {
    expect(calendarDay('não é data')).toBeNull()
  })

  it('devolve null para uma data que não existe', () => {
    expect(calendarDay('2026-02-30')).toBeNull()
  })
})

describe('daysSince', () => {
  const now = new Date(2026, 11, 10, 9, 30)

  it('conta dias de calendário: hoje é 0, ontem é 1', () => {
    expect(daysSince('2026-12-10', now)).toBe(0)
    expect(daysSince('2026-12-09', now)).toBe(1)
    expect(daysSince('2026-11-30', now)).toBe(10)
  })

  it('usa o dia de hoje no fuso do aparelho, perto da meia-noite', () => {
    const lateNight = new Date(2026, 11, 10, 23, 59)
    expect(daysSince('2026-12-10T15:00:00.000Z', lateNight)).toBe(0)
  })

  it('conta o mesmo número de dias para os três formatos', () => {
    for (const donationDate of [
      '2026-12-01',
      '2026-12-01T15:00:00.000Z',
      '2026-12-01T00:00:00.000Z',
    ]) {
      expect(daysSince(donationDate, new Date(2026, 11, 10, 9))).toBe(9)
    }
  })

  it('devolve null sem data válida', () => {
    expect(daysSince('sem data', now)).toBeNull()
  })
})

describe('formatLongDate', () => {
  it('monta dia e mês por extenso em pt-BR', () => {
    expect(formatLongDate({ year: 2026, month: 12, day: 1 })).toBe('1 de dezembro')
    expect(formatLongDate({ year: 2026, month: 8, day: 12 })).toBe('12 de agosto')
  })

  it('acrescenta o ano na data completa', () => {
    expect(formatFullDate({ year: 2026, month: 12, day: 8 })).toBe('8 de dezembro de 2026')
  })
})

describe('stripTrailingEmoji', () => {
  it.each([
    [
      'Nunca doou sangue - doe pela primeira vez e salve 4 vidas! 😊',
      'Nunca doou sangue - doe pela primeira vez e salve 4 vidas!',
    ],
    [
      'Última doação há 39 dias - você já pode doar novamente! 🎉',
      'Última doação há 39 dias - você já pode doar novamente!',
    ],
    [
      'Você já doou 4 vezes no período de 1 ano - você ainda não pode doar novamente. 💔',
      'Você já doou 4 vezes no período de 1 ano - você ainda não pode doar novamente.',
    ],
    [
      'Você doou sangue nas últimas 24 horas. Obrigado por ajudar a salvar vidas! 💖',
      'Você doou sangue nas últimas 24 horas. Obrigado por ajudar a salvar vidas!',
    ],
    [
      'Última doação há 10 dias - você ainda não pode doar novamente. 💔',
      'Última doação há 10 dias - você ainda não pode doar novamente.',
    ],
  ])('tira o emoji final de "%s"', (label, expected) => {
    expect(stripTrailingEmoji(label)).toBe(expected)
  })

  it('não muda texto sem emoji', () => {
    expect(stripTrailingEmoji('Texto simples')).toBe('Texto simples')
  })
})

describe('unseenItemsText', () => {
  it('usa o singular para um item', () => {
    expect(unseenItemsText(1)).toBe('1 item novo para o seu avatar')
  })

  it('usa o plural para dois ou mais', () => {
    expect(unseenItemsText(2)).toBe('2 itens novos para o seu avatar')
  })
})

describe('summaryValues', () => {
  it('mostra 0 quando ainda não há doações nem vidas', () => {
    expect(summaryValues({ totalDonations: 0, livesSaved: 0, bloodType: 'O+' })).toEqual({
      donations: '0',
      bloodType: 'O+',
      lives: '0',
    })
  })

  it('mostra 0 quando as métricas ainda não chegaram', () => {
    expect(summaryValues(null)).toEqual({
      donations: '0',
      bloodType: 'Não informado',
      lives: '0',
    })
  })

  it('troca tipo sanguíneo ausente, traço ou N/A por Não informado', () => {
    for (const bloodType of [null, undefined, '', '-', 'N/A', 'n/a']) {
      expect(summaryValues({ bloodType }).bloodType).toBe('Não informado')
    }
  })

  it('mantém o tipo sanguíneo quando existe', () => {
    expect(summaryValues({ bloodType: 'AB-' }).bloodType).toBe('AB-')
  })
})

describe('confirmedLastDonation', () => {
  const donations = [
    { id: 1, donationDate: '2026-03-10T15:00:00.000Z', reviewStatus: 'confirmed' },
    { id: 2, donationDate: '2026-09-02', reviewStatus: 'pending' },
    { id: 3, donationDate: '2026-10-20', reviewStatus: 'rejected' },
    { id: 4, donationDate: '2026-06-05T00:00:00.000Z', reviewStatus: 'confirmed' },
  ]

  it('escolhe a confirmada de data mais recente', () => {
    expect(confirmedLastDonation(donations)?.id).toBe(4)
  })

  it('ignora pendente e recusada, mesmo com data mais nova', () => {
    expect(confirmedLastDonation([donations[1], donations[2]])).toBeNull()
  })

  it('devolve null sem nenhuma doação', () => {
    expect(confirmedLastDonation([])).toBeNull()
  })
})

describe('newestDonation', () => {
  it('escolhe a doação de data mais recente, qualquer que seja o status', () => {
    const donations = [
      { id: 1, donationDate: '2026-03-10T15:00:00.000Z' },
      { id: 2, donationDate: '2026-12-08T15:00:00.000Z' },
      { id: 3, donationDate: '2026-09-02' },
    ]
    expect(newestDonation(donations)?.id).toBe(2)
  })

  it('devolve null sem doações', () => {
    expect(newestDonation([])).toBeNull()
  })
})

describe('pendingNewerThanConfirmed', () => {
  it('considera mais nova a pendente de dia posterior', () => {
    expect(pendingNewerThanConfirmed('2026-12-08', '2026-12-06')).toBe(true)
  })

  it('considera antiga a pendente de dia anterior', () => {
    expect(pendingNewerThanConfirmed('2026-11-01', '2026-12-06')).toBe(false)
  })

  it('no mesmo dia, não considerada mais nova', () => {
    expect(pendingNewerThanConfirmed('2026-12-06', '2026-12-06')).toBe(false)
  })

  it('sem pendente, não é mais nova', () => {
    expect(pendingNewerThanConfirmed(null, '2026-12-06')).toBe(false)
  })

  it('pendente sem confirmada é mais nova', () => {
    expect(pendingNewerThanConfirmed('2026-12-08', null)).toBe(true)
  })

  it('ignora data inválida', () => {
    expect(pendingNewerThanConfirmed('sem data', '2026-12-06')).toBe(false)
  })
})

describe('homeStatusView', () => {
  const now = new Date(2026, 11, 10, 9, 30)
  const ableLabel = 'Última doação há 39 dias - você já pode doar novamente! 🎉'

  it('pode doar: título, apoio com dias e data, Onde doar primary e Registrar secondary', () => {
    const view = homeStatusView({
      status: 'able-to-donate',
      label: ableLabel,
      confirmedDonationDate: '2026-11-01T15:00:00.000Z',
      now,
    })
    expect(view).toMatchObject({
      state: 'able-to-donate',
      tone: 'ready',
      drop: 'full',
      title: 'Você já pode doar',
      subtitle: 'Sua última doação foi há 39 dias, em 1 de novembro.',
    })
    expect(view.actions).toEqual([
      { label: 'Onde doar', to: '/where', variant: 'primary' },
      { label: 'Registrar doação', to: '/donations/new', variant: 'secondary' },
    ])
  })

  it('pode doar: usa 1 dia no singular', () => {
    const view = homeStatusView({
      status: 'able-to-donate',
      label: '',
      confirmedDonationDate: '2026-12-09T15:00:00.000Z',
      now,
    })
    expect(view.subtitle).toBe('Sua última doação foi há 1 dia, em 9 de dezembro.')
  })

  it('pode doar com doação no próprio dia: apoio diz hoje', () => {
    const view = homeStatusView({
      status: 'able-to-donate',
      label: ableLabel,
      confirmedDonationDate: '2026-12-10T15:00:00.000Z',
      now,
    })
    expect(view.subtitle).toBe('Sua última doação foi hoje.')
  })

  it('pode doar sem data confirmada: apoio cai no texto da store sem emoji', () => {
    const view = homeStatusView({
      status: 'able-to-donate',
      label: ableLabel,
      confirmedDonationDate: null,
      now,
    })
    expect(view.subtitle).toBe('Última doação há 39 dias - você já pode doar novamente!')
  })

  it('nunca doou: título, apoio próprio e as duas ações com Onde doar primary', () => {
    const view = homeStatusView({
      status: 'never-donated',
      label: 'Nunca doou sangue - doe pela primeira vez e salve 4 vidas! 😊',
      confirmedDonationDate: null,
      now,
    })
    expect(view).toMatchObject({
      state: 'never-donated',
      tone: 'neutral',
      drop: 'empty',
      title: 'Faça sua primeira doação',
      subtitle: 'Uma doação pode ajudar até 4 pessoas. Veja onde doar.',
    })
    expect(view.actions).toEqual([
      { label: 'Onde doar', to: '/where', variant: 'primary' },
      { label: 'Registrar doação', to: '/donations/new', variant: 'secondary' },
    ])
  })

  it('ainda não pode doar: título, apoio da store e Registrar doação secondary', () => {
    const view = homeStatusView({
      status: 'unable-to-donate',
      label: 'Você doou sangue nas últimas 24 horas. Obrigado por ajudar a salvar vidas! 💖',
      confirmedDonationDate: '2026-12-10T15:00:00.000Z',
      now,
    })
    expect(view).toMatchObject({
      state: 'unable-to-donate',
      tone: 'neutral',
      drop: 'paused',
      title: 'Ainda não pode doar',
      subtitle: 'Você doou sangue nas últimas 24 horas. Obrigado por ajudar a salvar vidas!',
    })
    expect(view.actions).toEqual([
      { label: 'Registrar doação', to: '/donations/new', variant: 'secondary' },
    ])
  })

  it('não pode doar no intervalo: frase própria e 1 dia no singular', () => {
    const view = homeStatusView({
      status: 'unable-to-donate',
      label: 'Última doação há 1 dia - você ainda não pode doar novamente. 💔',
      confirmedDonationDate: '2026-12-09T15:00:00.000Z',
      now,
    })
    expect(view.subtitle).toBe(
      'Você doou há 1 dia. O intervalo entre doações ainda não terminou.',
    )
  })

  it('não pode doar no intervalo: frase própria no plural', () => {
    const view = homeStatusView({
      status: 'unable-to-donate',
      label: 'Última doação há 10 dias - você ainda não pode doar novamente. 💔',
      confirmedDonationDate: '2026-11-30T15:00:00.000Z',
      now,
    })
    expect(view.subtitle).toBe(
      'Você doou há 10 dias. O intervalo entre doações ainda não terminou.',
    )
  })

  it('não pode doar no limite anual: mantém a frase da store sem emoji', () => {
    const view = homeStatusView({
      status: 'unable-to-donate',
      label:
        'Você já doou 4 vezes no período de 1 ano - você ainda não pode doar novamente. 💔',
      confirmedDonationDate: '2026-12-10T15:00:00.000Z',
      now,
    })
    expect(view.subtitle).toBe(
      'Você já doou 4 vezes no período de 1 ano - você ainda não pode doar novamente.',
    )
  })

  it('não pode doar com rótulo desconhecido: cai no texto da store sem emoji', () => {
    const view = homeStatusView({
      status: 'unable-to-donate',
      label: 'Texto novo da store, sem casar com o padrão. 🩸',
      confirmedDonationDate: '2026-12-10T15:00:00.000Z',
      now,
    })
    expect(view.subtitle).toBe('Texto novo da store, sem casar com o padrão.')
  })

  it('doação pendente mais nova: estado pending-review, data por extenso e Ver doação', () => {
    const view = homeStatusView({
      status: 'able-to-donate',
      label: ableLabel,
      confirmedDonationDate: '2026-12-06T15:00:00.000Z',
      pendingDonationDate: '2026-12-08T15:00:00.000Z',
      now,
    })
    expect(view).toMatchObject({
      state: 'pending-review',
      tone: 'neutral',
      drop: 'empty',
      title: 'Confirme sua doação de 8 de dezembro',
      subtitle: 'Você fez esta doação? Confirme para ela contar nas suas doações.',
    })
    expect(view.actions).toEqual([
      { label: 'Ver doação', scrollTo: 'ultima-doacao', variant: 'primary' },
    ])
    expect(view.actions.some((action) => action.to === '/where')).toBe(false)
    expect(view.title).not.toContain('já pode doar')
    expect(view.subtitle).not.toContain('já pode doar')
  })

  it('doação pendente sem nenhuma confirmada: também cai em pending-review', () => {
    const view = homeStatusView({
      status: 'never-donated',
      label: 'Nunca doou sangue - doe pela primeira vez e salve 4 vidas! 😊',
      confirmedDonationDate: null,
      pendingDonationDate: '2026-12-08T15:00:00.000Z',
      now,
    })
    expect(view.state).toBe('pending-review')
    expect(view.title).toBe('Confirme sua doação de 8 de dezembro')
  })

  it('doação pendente do mesmo ano: o título fica sem o ano', () => {
    const view = homeStatusView({
      status: 'able-to-donate',
      label: ableLabel,
      confirmedDonationDate: '2026-12-06T15:00:00.000Z',
      pendingDonationDate: '2026-12-08T15:00:00.000Z',
      now,
    })
    expect(view.title).toBe('Confirme sua doação de 8 de dezembro')
    expect(view.title).not.toContain('2026')
  })

  it('doação pendente de outro ano: o título mostra o ano', () => {
    const view = homeStatusView({
      status: 'never-donated',
      label: 'Nunca doou sangue - doe pela primeira vez e salve 4 vidas! 😊',
      confirmedDonationDate: null,
      pendingDonationDate: '2025-12-20T15:00:00.000Z',
      now: new Date(2026, 0, 5, 12, 0),
    })
    expect(view.state).toBe('pending-review')
    expect(view.title).toBe('Confirme sua doação de 20 de dezembro de 2025')
  })

  it('virada de ano: 31/12 pendente aparece com o ano anterior no dia 1º', () => {
    const pendingDate = '2025-12-31T15:00:00.000Z'
    expect(calendarDay(pendingDate)).toEqual({ year: 2025, month: 12, day: 31 })

    const view = homeStatusView({
      status: 'never-donated',
      label: 'Nunca doou sangue - doe pela primeira vez e salve 4 vidas! 😊',
      confirmedDonationDate: null,
      pendingDonationDate: pendingDate,
      now: new Date(2026, 0, 1, 0, 30),
    })
    expect(view.state).toBe('pending-review')
    expect(view.title).toBe('Confirme sua doação de 31 de dezembro de 2025')
  })

  it('doação pendente mais antiga: o estado normal permanece', () => {
    const view = homeStatusView({
      status: 'unable-to-donate',
      label: 'Última doação há 10 dias - você ainda não pode doar novamente. 💔',
      confirmedDonationDate: '2026-11-30T15:00:00.000Z',
      pendingDonationDate: '2026-11-01T15:00:00.000Z',
      now,
    })
    expect(view.state).toBe('unable-to-donate')
    expect(view.actions.some((action) => action.label === 'Ver doação')).toBe(false)
  })

  it('doação pendente do mesmo dia da confirmada: o estado normal permanece', () => {
    const view = homeStatusView({
      status: 'able-to-donate',
      label: ableLabel,
      confirmedDonationDate: '2026-12-10T15:00:00.000Z',
      pendingDonationDate: '2026-12-10T12:00:00.000Z',
      now,
    })
    expect(view.state).toBe('able-to-donate')
  })
})
