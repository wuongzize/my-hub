import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FinanceCategory } from '../../schema'
import { TxForm } from './TxForm'

const cat = (id: string, name: string, type: 'expense' | 'income', archived = false): FinanceCategory => ({ id, name, type, archived, icon: '•', color: '#000', order: 0, schemaVersion: 1, createdAt: 0, updatedAt: 0 })
const cats = [cat('food', '餐饮', 'expense'), cat('old', '旧类别', 'expense', true), cat('sal', '薪水', 'income')]

describe('TxForm quick add', () => {
  it('amount → category → save in three steps', async () => {
    const onSubmit = vi.fn()
    render(<TxForm quick categories={cats} onSubmit={onSubmit} />)
    const save = screen.getByRole('button', { name: '保存' })
    expect(screen.getByLabelText('金额')).toHaveFocus()
    expect(save).toBeDisabled()
    await userEvent.keyboard('12.5')
    await userEvent.click(screen.getByRole('radio', { name: /餐饮/ }))
    await userEvent.click(save)
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ type: 'expense', amountCents: 1250, categoryId: 'food', note: '' }))
    // 清空并重新聚焦，方便连续记账
    expect(screen.getByLabelText('金额')).toHaveValue('')
    expect(screen.getByLabelText('金额')).toHaveFocus()
  })

  it('hides archived categories and switches to income categories', async () => {
    render(<TxForm quick categories={cats} onSubmit={() => {}} />)
    expect(screen.queryByRole('radio', { name: /旧类别/ })).toBeNull()
    await userEvent.click(screen.getByRole('radio', { name: '收入' }))
    expect(screen.getByRole('radio', { name: /薪水/ })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /餐饮/ })).toBeNull()
  })

  it('Enter submits when valid', async () => {
    const onSubmit = vi.fn()
    render(<TxForm quick categories={cats} onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('radio', { name: /餐饮/ }))
    await userEvent.type(screen.getByLabelText('金额'), '8{Enter}')
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 800 }))
  })
})

describe('TxForm 账户', () => {
  const acc = (id: string, name: string) => ({ id, name, kind: 'cash', currency: 'MYR', balanceCents: 0, balanceAt: 0, note: '', order: 0, archived: false, schemaVersion: 1, createdAt: 0, updatedAt: 0 }) as const
  const accounts = [acc('cash', '现金'), acc('bank', '银行卡')]

  it('没有账户时不显示；默认「不记」', async () => {
    localStorage.clear()
    const onSubmit = vi.fn()
    const { unmount } = render(<TxForm quick categories={cats} onSubmit={onSubmit} />)
    expect(screen.queryByRole('radiogroup', { name: '账户' })).toBeNull()
    unmount()
    render(<TxForm quick categories={cats} accounts={[...accounts]} onSubmit={onSubmit} />)
    expect(screen.getByRole('radio', { name: '不记' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('5')
    await userEvent.click(screen.getByRole('radio', { name: /餐饮/ }))
    await userEvent.click(screen.getByRole('button', { name: '保存' }))
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ accountId: null }))
  })

  it('记住上次用的账户', async () => {
    localStorage.clear()
    const onSubmit = vi.fn()
    const { unmount } = render(<TxForm quick categories={cats} accounts={[...accounts]} onSubmit={onSubmit} />)
    await userEvent.keyboard('5')
    await userEvent.click(screen.getByRole('radio', { name: /餐饮/ }))
    await userEvent.click(screen.getByRole('radio', { name: '银行卡' }))
    await userEvent.click(screen.getByRole('button', { name: '保存' }))
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ accountId: 'bank' }))
    unmount()
    render(<TxForm quick categories={cats} accounts={[...accounts]} onSubmit={onSubmit} />)
    expect(screen.getByRole('radio', { name: '银行卡' })).toHaveAttribute('aria-checked', 'true')
  })
})
