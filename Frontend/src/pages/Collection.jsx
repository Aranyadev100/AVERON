import React, { useContext, useMemo, useState } from 'react'
import { ShopContext } from '../context/shop-context'
import ProductItem from '../components/ProductItem'
import { useSearchParams } from 'react-router-dom'

const defaultCategories = ['Men', 'Women', 'Kids']
const defaultSubCategories = ['Topwear', 'Bottomwear', 'Winterwear']

const normalizeValue = (value) => String(value ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '')
const productDate = (product) => Number(product.date) || new Date(product.createdAt || 0).getTime()

const Collection = () => {
  const {
    products,
    productsLoading,
    productsError,
    getProductsData,
    search,
    setSearch,
    showSearch,
  } = useContext(ShopContext)
  const [showFilter, setShowFilter] = useState(false)
  const [page, setPage] = useState(1)
  const pageSize = 12
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.getAll('category').filter((value) => value.trim())
  const [subCategory, setSubCategory] = useState([])
  const [selectedSizes, setSelectedSizes] = useState([])
  const [selectedColors, setSelectedColors] = useState([])
  const [priceRange, setPriceRange] = useState({ min: '', max: '' })
  const [sortType, setSortType] = useState(searchParams.get('sort') === 'latest' ? 'latest' : 'relevant')
  const categories = useMemo(() => [...new Set([
    ...defaultCategories,
    ...products.map((item) => item.category).filter(Boolean),
  ])], [products])
  const subCategories = useMemo(() => [...new Set([
    ...defaultSubCategories,
    ...products.map((item) => item.subCategory).filter(Boolean),
  ])], [products])
  const availableSizes = useMemo(() => [...new Set(
    products.flatMap((item) => Array.isArray(item.sizes) ? item.sizes : [])
  )].sort(), [products])
  const availableColors = useMemo(() => [...new Set(
    products.map((item) => typeof item.color === 'string' ? item.color.trim() : '').filter(Boolean)
  )].sort((a, b) => a.localeCompare(b)), [products])

  const toggleFilter = (value, selected, setSelected) => {
    setSelected(selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value])
  }
  const setCategory = (nextCategories) => {
    const params = new URLSearchParams(searchParams)
    params.delete('category')
    const uniqueCategories = nextCategories.filter((value, index, values) =>
      values.findIndex((candidate) => normalizeValue(candidate) === normalizeValue(value)) === index
    )
    uniqueCategories.forEach((value) => params.append('category', value))
    setSearchParams(params, { replace: true })
  }
  const toggleCategory = (value) => {
    const normalized = normalizeValue(value)
    setCategory(category.some((item) => normalizeValue(item) === normalized)
      ? category.filter((item) => normalizeValue(item) !== normalized)
      : [...category, value])
  }
  const selectedCategory = category.length === 1
    ? categories.find((value) => normalizeValue(value) === normalizeValue(category[0])) || category[0]
    : ''
  const collectionTitle = category.length === 0
    ? sortType === 'latest' ? 'New arrivals' : 'All collections'
    : category.length === 1
      ? `${selectedCategory} collection`
      : 'Selected collections'

  const query = showSearch ? search.trim().toLocaleLowerCase() : ''
  const minimumPrice = priceRange.min === '' ? null : Number(priceRange.min)
  const maximumPrice = priceRange.max === '' ? null : Number(priceRange.max)
  const filteredProducts = products.filter((item) => {
    const searchableText = [item.name, item.description, item.category, item.subCategory]
      .map((value) => String(value ?? ''))
      .join(' ')
      .toLocaleLowerCase()
    const itemPrice = Number(item.price)
    const itemSizes = Array.isArray(item.sizes) ? item.sizes : []

    return (!query || searchableText.includes(query)) &&
      (!category.length || category.some((value) => normalizeValue(value) === normalizeValue(item.category))) &&
      (!subCategory.length || subCategory.some((value) => normalizeValue(value) === normalizeValue(item.subCategory))) &&
      (!selectedSizes.length || selectedSizes.some((value) => itemSizes.includes(value))) &&
      (!selectedColors.length || selectedColors.some((value) => normalizeValue(value) === normalizeValue(item.color))) &&
      (minimumPrice === null || itemPrice >= minimumPrice) &&
      (maximumPrice === null || itemPrice <= maximumPrice)
  })

  if (sortType === 'low-high') filteredProducts.sort((a, b) => Number(a.price) - Number(b.price))
  if (sortType === 'high-low') filteredProducts.sort((a, b) => Number(b.price) - Number(a.price))
  if (sortType === 'latest') filteredProducts.sort((a, b) => productDate(b) - productDate(a))
  if (sortType === 'relevant') {
    filteredProducts.sort((a, b) =>
      Number(Boolean(b.bestseller)) - Number(Boolean(a.bestseller)) || productDate(b) - productDate(a)
    )
  }
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleProducts = filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams)
    params.delete('sort')
    params.delete('category')
    setSearchParams(params, { replace: true })
    setSubCategory([])
    setSelectedSizes([])
    setSelectedColors([])
    setPriceRange({ min: '', max: '' })
    setSortType('relevant')
    setSearch('')
    setPage(1)
  }

  return (
    <main className='collection-page'>
      <header className='collection-heading'>
        <div>
          <p className='eyebrow'>Find your next favourite</p>
          <h1>{collectionTitle}</h1>
          <p className='collection-intro'>Considered pieces for the way you move through the day.</p>
        </div>
        {!productsLoading && !productsError && (
          <p className='collection-count' aria-live='polite'>
            {filteredProducts.length} {filteredProducts.length === 1 ? 'piece' : 'pieces'}
          </p>
        )}
      </header>

      <nav className='collection-category-nav' aria-label='Shop by category'>
        <button
          type='button'
          className={category.length === 0 ? 'is-selected' : ''}
          onClick={() => {
            setCategory([])
            setPage(1)
          }}
          aria-pressed={category.length === 0}
        >
          All pieces <span>{products.length}</span>
        </button>
        {categories.map((value) => {
          const count = products.filter((item) => normalizeValue(item.category) === normalizeValue(value)).length
          const selected = category.some((item) => normalizeValue(item) === normalizeValue(value))

          return (
            <button
              type='button'
              key={value}
              className={selected ? 'is-selected' : ''}
              onClick={() => {
                toggleCategory(value)
                setPage(1)
              }}
              aria-pressed={selected}
            >
              {value} <span>{count}</span>
            </button>
          )
        })}
      </nav>

      <div className='collection-layout'>
        <aside className='collection-filters' aria-label='Product filters'>
          <button
            type='button'
            className='filter-toggle'
            onClick={() => setShowFilter((visible) => !visible)}
            aria-expanded={showFilter}
          >
            <span>Refine your selection</span>
            <span className='filter-toggle-icon' aria-hidden='true'>{showFilter ? '−' : '+'}</span>
          </button>

          <div className={`filter-groups${showFilter ? ' is-open' : ''}`}>
            <fieldset className='filter-group'>
              <legend>Category</legend>
              {categories.map((value) => (
                <label key={value} className='filter-option'>
                  <input
                    type='checkbox'
                    checked={category.some((item) => normalizeValue(item) === normalizeValue(value))}
                    onChange={() => {
                      toggleCategory(value)
                      setPage(1)
                    }}
                  />
                  <span>{value}</span>
                </label>
              ))}
            </fieldset>

            <fieldset className='filter-group'>
              <legend>Subcategory</legend>
              {subCategories.map((value) => (
                <label key={value} className='filter-option'>
                  <input
                    type='checkbox'
                    checked={subCategory.includes(value)}
                    onChange={() => {
                      toggleFilter(value, subCategory, setSubCategory)
                      setPage(1)
                    }}
                  />
                  <span>{value}</span>
                </label>
              ))}
            </fieldset>

            <fieldset className='filter-group'>
              <legend>Size</legend>
              {availableSizes.length ? availableSizes.map((value) => (
                <label key={value} className='filter-option'>
                  <input
                    type='checkbox'
                    checked={selectedSizes.includes(value)}
                    onChange={() => {
                      toggleFilter(value, selectedSizes, setSelectedSizes)
                      setPage(1)
                    }}
                  />
                  <span>{value}</span>
                </label>
              )) : <p className='filter-hint'>Sizes will appear when products are available.</p>}
            </fieldset>

            <fieldset className='filter-group'>
              <legend>Colour</legend>
              {availableColors.length > 0 ? availableColors.map((value) => (
                <label key={value} className='filter-option'>
                  <input
                    type='checkbox'
                    checked={selectedColors.includes(value)}
                    onChange={() => {
                      toggleFilter(value, selectedColors, setSelectedColors)
                      setPage(1)
                    }}
                  />
                  <span>{value}</span>
                </label>
              )) : <p className='filter-hint'>Colour filters will appear as colour details are added to products.</p>}
            </fieldset>

            <fieldset className='filter-group'>
              <legend>Price</legend>
              <div className='filter-price-range'>
                <label>
                  <span>From</span>
                  <input
                    type='number'
                    min='0'
                    step='any'
                    inputMode='decimal'
                    value={priceRange.min}
                    onChange={(event) => {
                      setPriceRange((current) => ({ ...current, min: event.target.value }))
                      setPage(1)
                    }}
                    aria-label='Minimum price'
                    placeholder='0'
                  />
                </label>
                <label>
                  <span>To</span>
                  <input
                    type='number'
                    min='0'
                    step='any'
                    inputMode='decimal'
                    value={priceRange.max}
                    onChange={(event) => {
                      setPriceRange((current) => ({ ...current, max: event.target.value }))
                      setPage(1)
                    }}
                    aria-label='Maximum price'
                    placeholder='Any'
                  />
                </label>
              </div>
              {minimumPrice !== null && maximumPrice !== null && minimumPrice > maximumPrice && (
                <p className='filter-hint' role='alert'>Minimum price must not exceed maximum price.</p>
              )}
            </fieldset>

            {(category.length > 0 || subCategory.length > 0 || selectedSizes.length > 0 || selectedColors.length > 0 ||
              priceRange.min !== '' || priceRange.max !== '' || sortType !== 'relevant' || (showSearch && search.trim())) && (
              <button type='button' className='clear-filters' onClick={clearFilters}>Clear all</button>
            )}
          </div>
        </aside>

        <section className='collection-results' aria-label='Products'>
          <div className='collection-toolbar'>
            <p className='collection-toolbar-label'>The collection</p>
            <label className='sort-control'>
              <span>Sort by</span>
              <select aria-label='Sort products' value={sortType} onChange={(event) => {
                const nextSort = event.target.value
                const params = new URLSearchParams(searchParams)
                if (nextSort === 'latest') params.set('sort', nextSort)
                else params.delete('sort')
                setSearchParams(params, { replace: true })
                setSortType(nextSort)
                setPage(1)
              }}>
                <option value='relevant'>Recommended</option>
                <option value='latest'>Latest</option>
                <option value='low-high'>Price: low to high</option>
                <option value='high-low'>Price: high to low</option>
              </select>
            </label>
          </div>

          {productsLoading ? (
            <div className='products-grid' aria-label='Loading products' aria-busy='true'>
              {Array.from({ length: 8 }, (_, index) => <div key={index} className='product-skeleton' />)}
            </div>
          ) : productsError ? (
            <div className='collection-state' role='alert'>
              <h2>We couldn’t load the collection.</h2>
              <p>{productsError}</p>
              <button type='button' className='text-action' onClick={getProductsData}>Try again</button>
            </div>
          ) : products.length === 0 ? (
            <div className='collection-state'>
              <h2>The collection is being refreshed.</h2>
              <p>There are no products available right now. Please check back soon.</p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className='products-grid'>
              {visibleProducts.map((item) => (
                <ProductItem
                  key={item._id}
                  id={item._id}
                  name={item.name}
                  price={item.price}
                  image={item.image}
                />
              ))}
              {pageCount > 1 && (
                <nav className='collection-pagination' aria-label='Collection pages'>
                  <button type='button' onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} aria-label='Previous page'>
                    Previous
                  </button>
                  <span aria-live='polite'>Page {currentPage} of {pageCount}</span>
                  <button type='button' onClick={() => setPage(currentPage + 1)} disabled={currentPage === pageCount} aria-label='Next page'>
                    Next
                  </button>
                </nav>
              )}
            </div>
          ) : (
            <div className='collection-state'>
              <h2>No pieces found.</h2>
              <p>Try changing your search or removing a filter to see more of the collection.</p>
              <button type='button' className='text-action' onClick={clearFilters}>Clear filters</button>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default Collection
