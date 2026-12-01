import React, { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from '../utils/notifications'
import { backendUrl } from '../config'

const Customers = ({ token }) => {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase()
  const visibleCustomers = customers.filter((customer) =>
    [customer.name, customer.email]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedQuery))
  )

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const response = await axios.get(`${backendUrl}/api/user/customers`, { headers: { token } })
      if (!response.data.success || !Array.isArray(response.data.customers)) {
        throw new Error(response.data.message || 'The customer service returned an invalid response')
      }
      setCustomers(response.data.customers)
    } catch (error) {
      const message = error.response?.data?.message || error.message
      setLoadError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadCustomers()
  }, [loadCustomers])

  return (
    <main className='admin-content-page admin-customers-page'>
      <header className='admin-content-heading'>
        <div>
          <p className='admin-eyebrow'>CUSTOMER ACCOUNTS</p>
          <h1>Customers {!loading && <span>({customers.length})</span>}</h1>
          <p>A closer view of the people who make AVERON.</p>
        </div>
        <div className='admin-heading-actions'>
          <button type='button' onClick={loadCustomers} disabled={loading} className='admin-refresh-button'>{loading ? 'Updating…' : 'Refresh'}</button>
        </div>
      </header>

      <section className='admin-customer-tools' aria-label='Customer search'>
        <label className='admin-search-field'>
          <span className='admin-search-icon' aria-hidden='true'>⌕</span>
          <input
            type='search'
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder='Search by name or email…'
            aria-label='Search customers'
          />
        </label>
        <p aria-live='polite'>{loading ? 'Updating customer list…' : `${visibleCustomers.length} of ${customers.length} customers`}</p>
      </section>

      {loadError && (
        <div className='admin-data-error' role='alert'>
          <p>Customers could not be loaded: {loadError}</p>
          <button type='button' onClick={loadCustomers} disabled={loading}>Try again</button>
        </div>
      )}
      {loading ? (
        <p role='status' className='admin-loading'>Loading customers…</p>
      ) : loadError ? null : customers.length === 0 ? (
        <p className='admin-empty-panel'>No customer accounts yet.</p>
      ) : visibleCustomers.length === 0 ? (
        <p className='admin-empty-panel'>No customers match your search. Try another name or email address.</p>
      ) : (
        <div className='admin-table-scroll admin-customer-table-wrap'>
          <table className='admin-data-table w-full min-w-[560px] text-left text-sm'>
            <thead>
              <tr>
                <th scope='col' className='px-4 py-3'>Name</th>
                <th scope='col' className='px-4 py-3'>Email</th>
                <th scope='col' className='px-4 py-3'>Joined</th>
              </tr>
            </thead>
            <tbody>
              {visibleCustomers.map((customer) => (
                <tr key={customer._id} className='border-t'>
                  <td className='px-4 py-3 font-medium text-gray-800'>{customer.name}</td>
                  <td className='px-4 py-3 text-gray-600'>{customer.email}</td>
                  <td className='px-4 py-3 text-gray-600'>{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default Customers
