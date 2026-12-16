import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router'
import { describe, expect, it, test } from 'vitest'

import { renderInApp } from '@/test/app'
import { DataTable, tableColumns, type Columns } from './DataTable'

type Person = { id: number; name: string; city: string | null; age: number }

const PEOPLE: Person[] = [
  // The first row has no city: a column must still be searched when its first value is blank.
  { id: 1, name: 'Rosa', city: null, age: 31 },
  { id: 2, name: 'Maria Chen', city: 'Oakland', age: 52 },
  { id: 3, name: 'Ben Carter', city: 'Fresno', age: 9 },
]

const column = tableColumns<Person>()
const COLUMNS: Columns<Person> = [
  column.accessor('name', { header: 'Name', sortFn: 'text', enableGlobalFilter: true }),
  column.accessor((row) => row.city ?? undefined, {
    id: 'city',
    header: 'City',
    sortFn: 'text',
    enableGlobalFilter: true,
  }),
  column.accessor('age', { header: 'Age', sortFn: 'basic' }),
]

function Address() {
  return <output data-testid="address">{useLocation().search}</output>
}

function show(rows: Person[], address = '/people') {
  renderInApp(
    <>
      <DataTable
        noun={{ one: 'person', many: 'people' }}
        rows={rows}
        columns={COLUMNS}
        defaultSort={{ id: 'name', desc: false }}
        filter={{
          label: 'Filter people by age',
          defaultValue: 'all',
          options: [
            { value: 'all', label: 'All', matches: () => true },
            { value: 'over-30', label: 'Over 30', matches: ({ age }) => age > 30 },
            { value: 'over-90', label: 'Over 90', matches: ({ age }) => age > 90 },
          ],
        }}
        nameOf={({ name }) => name}
        onEdit={() => {}}
        onDelete={() => {}}
        newButton={<button>New person</button>}
      />
      <Address />
    </>,
    { address },
  )
  return userEvent.setup()
}

const names = () => screen.getAllByRole('rowheader').map((cell) => cell.textContent)
const search = () => screen.getByRole('searchbox', { name: 'Search people' })
const heading = (name: string) => screen.getByRole('columnheader', { name })
const rowCount = () => screen.getByText(/^\s*(person|people)$/)

describe('F-12: search (TBL-1, CON-2)', () => {
  test.each([
    ['MARIA', ['Maria Chen']],
    ['chen', ['Maria Chen']],
    ['maria ch', ['Maria Chen']],
    [' fresno ', ['Ben Carter']],
    ['ar', ['Ben Carter', 'Maria Chen']],
  ])('"%s" finds %j', async (text, found) => {
    const user = show(PEOPLE)
    await user.type(search(), text)
    expect(names()).toEqual(found)
  })

  it('covers the text columns, and not the others', async () => {
    const user = show(PEOPLE)
    await user.type(search(), '52')
    expect(screen.getByText('No people match "52".')).toBeVisible()
  })
})

describe('F-13: sorting (TBL-2, A11Y-4)', () => {
  it('opens on the default sort', () => {
    show(PEOPLE)
    expect(names()).toEqual(['Ben Carter', 'Maria Chen', 'Rosa'])
    expect(heading('Name')).toHaveAttribute('aria-sort', 'ascending')
    expect(heading('Age')).toHaveAttribute('aria-sort', 'none')
  })

  it('sorts by the heading clicked, and reverses it on a second click', async () => {
    const user = show(PEOPLE)
    await user.click(within(heading('Age')).getByRole('button'))
    expect(names()).toEqual(['Ben Carter', 'Rosa', 'Maria Chen'])
    expect(heading('Age')).toHaveAttribute('aria-sort', 'ascending')
    expect(heading('Name')).toHaveAttribute('aria-sort', 'none')

    await user.click(within(heading('Age')).getByRole('button'))
    expect(names()).toEqual(['Maria Chen', 'Rosa', 'Ben Carter'])
    expect(heading('Age')).toHaveAttribute('aria-sort', 'descending')
  })

  it('keeps blank values last in both directions', async () => {
    const user = show(PEOPLE)
    await user.click(within(heading('City')).getByRole('button'))
    expect(names()).toEqual(['Ben Carter', 'Maria Chen', 'Rosa'])
    await user.click(within(heading('City')).getByRole('button'))
    expect(names()).toEqual(['Maria Chen', 'Ben Carter', 'Rosa'])
  })
})

describe('F-14: pages, counts and empty tables (TBL-5, TBL-7)', () => {
  const many: Person[] = Array.from({ length: 120 }, (_, index) => ({
    id: index + 1,
    name: `Person ${String(index + 1).padStart(3, '0')}`,
    city: null,
    age: 40,
  }))

  it('shows 50 rows a page', async () => {
    const user = show(many)
    expect(rowCount()).toHaveTextContent('120 people')
    expect(screen.getByText('1–50 of 120')).toBeVisible()
    expect(names()).toHaveLength(50)

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('51–100 of 120')).toBeVisible()
    expect(names()[0]).toBe('Person 051')
    expect(screen.getByTestId('address')).toHaveTextContent('?page=2')

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('101–120 of 120')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('goes back to the first page on a new search', async () => {
    const user = show(many, '/people?page=3')
    expect(screen.getByText('101–120 of 120')).toBeVisible()
    await user.type(search(), 'person 11')
    expect(screen.getByText('1–10 of 10')).toBeVisible()
    expect(screen.getByTestId('address')).not.toHaveTextContent('page')
  })

  it('goes back to the first page on a new filter', async () => {
    const user = show(many, '/people?page=3')
    await user.click(screen.getByRole('radio', { name: /Over 30/ }))
    expect(screen.getByText('1–50 of 120')).toBeVisible()
  })

  it('shows the last page when the address asks for one that no longer exists', () => {
    show(PEOPLE, '/people?page=9')
    expect(names()).toHaveLength(3)
  })

  it('counts the rows that match, with the right word', async () => {
    const user = show(PEOPLE)
    expect(rowCount()).toHaveTextContent('3 people')
    await user.type(search(), 'rosa')
    expect(rowCount()).toHaveTextContent('1 person')
  })

  it('says what to do when there are no rows at all', () => {
    show([])
    expect(screen.getByText('No people yet.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'New person' })).toBeVisible()
  })

  it('says so when nothing matches the search or the filter', async () => {
    const user = show(PEOPLE)
    await user.click(screen.getByRole('radio', { name: /Over 90/ }))
    expect(screen.getByText('No people match this filter.')).toBeVisible()
    await user.type(search(), 'acme')
    expect(screen.getByText('No people match "acme".')).toBeVisible()
  })
})
