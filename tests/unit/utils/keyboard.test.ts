import { describe, expect, it } from 'vitest'
import { isTextEntry } from '~/utils/keyboard'

const element = (overrides: Record<string, unknown>) => overrides as any

describe('isTextEntry', () => {
  it('accepts a text input', () => {
    expect(isTextEntry(element({ tagName: 'INPUT', type: 'text' }))).toBe(true)
    expect(isTextEntry(element({ tagName: 'INPUT', type: 'email' }))).toBe(true)
    expect(isTextEntry(element({ tagName: 'input' }))).toBe(true)
  })

  it('accepts textarea and select', () => {
    expect(isTextEntry(element({ tagName: 'TEXTAREA' }))).toBe(true)
    expect(isTextEntry(element({ tagName: 'SELECT' }))).toBe(true)
  })

  it('accepts contenteditable', () => {
    expect(
      isTextEntry(element({ tagName: 'DIV', isContentEditable: true }))
    ).toBe(true)
  })

  it('ignores readonly fields (select and date picker inputs)', () => {
    expect(
      isTextEntry(element({ tagName: 'INPUT', type: 'text', readOnly: true }))
    ).toBe(false)
    expect(
      isTextEntry(element({ tagName: 'TEXTAREA', readOnly: true }))
    ).toBe(false)
    expect(isTextEntry(element({ tagName: 'SELECT', readOnly: true }))).toBe(
      false
    )
  })

  it('ignores inputs that do not open a keyboard', () => {
    for (const type of [
      'checkbox',
      'radio',
      'button',
      'submit',
      'reset',
      'file',
      'range',
      'color',
      'hidden',
      'image',
    ]) {
      expect(isTextEntry(element({ tagName: 'INPUT', type }))).toBe(false)
    }
  })

  it('ignores anything else', () => {
    expect(isTextEntry(element({ tagName: 'DIV' }))).toBe(false)
    expect(isTextEntry(element({ tagName: 'BUTTON' }))).toBe(false)
    expect(isTextEntry(null)).toBe(false)
    expect(isTextEntry(undefined)).toBe(false)
  })
})
