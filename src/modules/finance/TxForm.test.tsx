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
