import axios from 'axios'
import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from '../utils/notifications'
import { backendUrl, currency, storeUrl } from '../config'

const getProductImageUrl = (image) => {
  const source = Array.isArray(image) ? image[0] : image
  return typeof source === 'string' && source.startsWith('/products/')
    ? `${storeUrl}${source}`
    : source
}

const List = ({ token }) => {
  // ডেটাবেস থেকে আসা প্রোডাক্টগুলো রাখার জন্য স্টেট
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const repeatedNames = [...new Set(list
    .filter((item, index, items) => items.findIndex((candidate) => candidate.name === item.name) !== index)
    .map((item) => item.name))]
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase()
  const visibleProducts = list
    .filter((item) => [item.name, item.category, item.subCategory, item.color]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedQuery)))
    .sort((first, second) => {
      if (sortBy === 'name') return String(first.name).localeCompare(String(second.name))
      if (sortBy === 'price-low') return Number(first.price) - Number(second.price)
      if (sortBy === 'price-high') return Number(second.price) - Number(first.price)
      return (Number(second.date) || new Date(second.createdAt || 0).getTime()) -
        (Number(first.date) || new Date(first.createdAt || 0).getTime())
    })

  // প্রোডাক্ট লিস্ট ফেস (Fetch) করার ফাংশন
  const fetchList = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const response = await axios.get(backendUrl + '/api/product/list')
      if (response.data.success && Array.isArray(response.data.products)) {
        setList(response.data.products) // প্রোডাক্টগুলো স্টেটে সেভ করা হলো
      } else {
        throw new Error(response.data.message || 'The catalogue service returned an invalid response')
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message
      setLoadError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  // প্রোডাক্ট ডিলিট করার ফাংশন
  const removeProduct = useCallback(async (id) => {
    try {
      const response = await axios.post(backendUrl + '/api/product/remove', { id }, { headers: { token } })
      if (response.data.success) {
        toast.success(response.data.message)
        await fetchList() // ডিলিট হওয়ার পর লিস্টটা আবার রিফ্রেশ করা
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }
  }, [fetchList, token])

  // পেজ লোড হওয়ার সাথে সাথে প্রোডাক্ট লিস্ট আনার জন্য useEffect
  useEffect(() => {
    fetchList()
  }, [fetchList])

  return (
    <main className='admin-content-page'>
      <header className='admin-content-heading'>
        <div>
          <p className='admin-eyebrow'>CATALOGUE MANAGEMENT</p>
          <h1>Products <span>({list.length})</span></h1>
          <p>Review and care for the pieces in your live collection.</p>
        </div>
        <Link to='/add' className='admin-action-link'>Add product <span aria-hidden='true'>+</span></Link>
      </header>
      {repeatedNames.length > 0 && (
        <p role='status' className='admin-duplicate-note'>
          These product names appear more than once: {repeatedNames.join(', ')}. Review each record before treating it as a duplicate.
        </p>
      )}
      
      <section className='admin-catalogue-tools' aria-label='Catalogue search and sort'>
        <label className='admin-search-field'>
          <span className='admin-search-icon' aria-hidden='true'>⌕</span>
          <input
            type='search'
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder='Search name, category, colour…'
            aria-label='Search catalogue'
          />
        </label>
        <label className='admin-sort-field'>
          <span>Sort by</span>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label='Sort catalogue'>
            <option value='newest'>Recently added</option>
            <option value='name'>Name</option>
            <option value='price-low'>Price: low to high</option>
            <option value='price-high'>Price: high to low</option>
          </select>
        </label>
        <p aria-live='polite'>{loading ? 'Updating catalogue…' : `${visibleProducts.length} of ${list.length} pieces`}</p>
      </section>

      {loadError ? (
        <div className='admin-data-error' role='alert'>
          <p>Products could not be loaded: {loadError}</p>
          <button type='button' onClick={fetchList} disabled={loading}>Try again</button>
        </div>
      ) : loading ? (
        <p role='status' className='admin-loading'>Loading products…</p>
      ) : visibleProducts.length === 0 ? (
        <p className='admin-empty-panel'>
          {normalizedQuery ? 'No products match your search. Try another name, category, or colour.' : 'There are no products in the catalogue yet.'}
        </p>
      ) : (
        <div className='admin-table-scroll admin-catalogue-table-wrap'>
          <div className='admin-catalogue-head grid items-center'>
            <b>Image</b><b>Name</b><b>Category</b><b>Type</b><b>Price</b><b>Colour</b><b>Stock</b><b>Action</b>
          </div>
          {visibleProducts.map((item) => (
            <div className='admin-catalogue-row grid items-center' key={item._id}>
              <img src={getProductImageUrl(item.image)} alt={item.name} loading='lazy' />
              <p>{item.name}</p>
              <p>{item.category}</p>
              <p>{item.subCategory}</p>
              <p>{currency}{Number(item.price).toLocaleString('en-IN')}</p>
              <p>{item.color || '—'}</p>
              <p>{Number.isSafeInteger(item.stock) ? item.stock : 'Not set'}</p>
              <div className='admin-catalogue-actions'>
                <Link to={`/edit/${item._id}`}>Edit</Link>
                <button type='button' onClick={() => removeProduct(item._id)} aria-label={`Remove ${item.name}`}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

export default List