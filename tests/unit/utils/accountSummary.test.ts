import { describe, expect, it } from 'vitest'

// O resumo e os motivos leem datas de calendário, então o fuso é fixado antes de qualquer Date.
process.env.TZ = 'America/Sao_Paulo'

import {
  accountSummaryLine,
  hasValidEmail,
  invalidReason,
  oldestConfirmedYear,
} from '~/utils/accountSummary'

const confirmed = (donationDate: string) => ({
  donationDate,
  reviewStatus: 'confirmed',
})

const pending = (donationDate: string) => ({
  donationDate,
  reviewStatus: 'pending',
})

const validForm = {
  givenName: 'Ana',
  surName: 'Lima',
  email: 'ana.lima@example.invalid',
  document: '12345678901',
  phone: '21999999999',
  address_postalCode: '20000000',
  address_state: 'RJ',
  address_city: 'Rio de Janeiro',
}

describe('fuso do teste', () => {
  it('roda em America/Sao_Paulo (UTC-3, sem horário de verão)', () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    expect(zone).toBe('America/Sao_Paulo')
    expect(new Date(2026, 11, 1).getTimezoneOffset()).toBe(180)
  })
})

describe('oldestConfirmedYear', () => {
  it('devolve null sem doações', () => {
    expect(oldestConfirmedYear([])).toBeNull()
    expect(oldestConfirmedYear(null)).toBeNull()
    expect(oldestConfirmedYear(undefined)).toBeNull()
  })

  it('escolhe o ano da confirmada mais antiga e ignora pendentes', () => {
    const donations = [
      confirmed('2021-05-10T15:00:00.000Z'),
      pending('2015-01-01T15:00:00.000Z'),
      confirmed('2019-01-01T00:00:00.000Z'),
    ]

    expect(oldestConfirmedYear(donations)).toBe(2019)
  })

  it('lê 1º de janeiro com hora UTC pelo prefixo da data', () => {
    expect(oldestConfirmedYear([confirmed('2019-01-01T00:00:00.000Z')])).toBe(
      2019,
    )
  })

  it('ignora data inválida', () => {
    expect(oldestConfirmedYear([confirmed('não é data')])).toBeNull()
  })

  it('sem confirmada, devolve null mesmo com pendentes', () => {
    expect(oldestConfirmedYear([pending('2018-03-04T15:00:00.000Z')])).toBeNull()
  })
})

describe('accountSummaryLine', () => {
  it('junta tipo, contagem e o ano mais antigo', () => {
    expect(
      accountSummaryLine({
        bloodType: 'O+',
        totalDonations: 7,
        donations: [
          confirmed('2023-04-02T15:00:00.000Z'),
          confirmed('2019-01-01T00:00:00.000Z'),
        ],
      }),
    ).toBe('Tipo O+ · 7 doações desde 2019')
  })

  it('usa singular para uma doação', () => {
    expect(
      accountSummaryLine({
        bloodType: 'A-',
        totalDonations: 1,
        donations: [confirmed('2024-08-09T15:00:00.000Z')],
      }),
    ).toBe('Tipo A- · 1 doação desde 2024')
  })

  it('sem doações confirmadas, mostra só o tipo', () => {
    expect(
      accountSummaryLine({ bloodType: 'O+', totalDonations: 0, donations: [] }),
    ).toBe('Tipo O+')
  })

  it('sem tipo, mostra "Tipo não informado"', () => {
    expect(
      accountSummaryLine({
        bloodType: '-',
        totalDonations: 3,
        donations: [confirmed('2020-02-02T15:00:00.000Z')],
      }),
    ).toBe('Tipo não informado · 3 doações desde 2020')
    expect(accountSummaryLine({ bloodType: null, totalDonations: 0 })).toBe(
      'Tipo não informado',
    )
  })

  it('quando o ano não é legível, omite o "desde"', () => {
    expect(
      accountSummaryLine({
        bloodType: 'B+',
        totalDonations: 2,
        donations: [confirmed('data sem formato')],
      }),
    ).toBe('Tipo B+ · 2 doações')
  })

  it('conta do total mesmo sem a lista de doações', () => {
    expect(
      accountSummaryLine({ bloodType: 'AB+', totalDonations: 2 }),
    ).toBe('Tipo AB+ · 2 doações')
  })
})

describe('hasValidEmail', () => {
  it('aceita endereço simples e recusa sem arroba ou domínio', () => {
    expect(hasValidEmail('ana.lima@example.invalid')).toBe(true)
    expect(hasValidEmail('ana@')).toBe(false)
    expect(hasValidEmail('ana example@teste.invalid')).toBe(false)
    expect(hasValidEmail('')).toBe(false)
  })
})

describe('invalidReason', () => {
  it('devolve vazio quando o formulário está completo e válido', () => {
    expect(invalidReason(validForm)).toBe('')
  })

  it('pede cada campo obrigatório vazio, na ordem do formulário', () => {
    expect(invalidReason({ ...validForm, givenName: '' })).toBe(
      'Falta preencher o nome',
    )
    expect(invalidReason({ ...validForm, surName: '' })).toBe(
      'Falta preencher o sobrenome',
    )
    expect(invalidReason({ ...validForm, email: '' })).toBe(
      'Falta preencher o e-mail',
    )
    expect(invalidReason({ ...validForm, document: '' })).toBe(
      'Falta preencher o CPF',
    )
    expect(invalidReason({ ...validForm, phone: '' })).toBe(
      'Falta preencher o telefone',
    )
  })

  it('pede 11 dígitos no CPF e no telefone', () => {
    expect(invalidReason({ ...validForm, document: '1234567890' })).toBe(
      'CPF precisa ter 11 dígitos',
    )
    expect(invalidReason({ ...validForm, phone: '2199999999' })).toBe(
      'Telefone precisa ter 11 dígitos',
    )
  })

  it('recusa e-mail inválido', () => {
    expect(invalidReason({ ...validForm, email: 'ana@' })).toBe(
      'E-mail inválido',
    )
  })

  it('pede CEP, estado e cidade juntos', () => {
    expect(invalidReason({ ...validForm, address_postalCode: '' })).toBe(
      'Informe CEP, estado e cidade',
    )
    expect(invalidReason({ ...validForm, address_state: '' })).toBe(
      'Informe CEP, estado e cidade',
    )
    expect(invalidReason({ ...validForm, address_city: '' })).toBe(
      'Informe CEP, estado e cidade',
    )
  })
})
