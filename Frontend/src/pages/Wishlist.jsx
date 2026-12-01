import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import ProductItem from '../components/ProductItem'
import { ShopContext } from '../context/shop-context'

const Wishlist = () => {
  const { products, productsLoading, productsError, wishlistItems } = useContext(ShopContext)
  const savedProducts = wishlistItems
    .map((itemId) => products.find((product) => product._id === itemId))
    .filter(Boolean)

  return (
    <main className='collection-page wishlist-page'>
      <header className='collection-heading'>
        <div>
          <p className='eyebrow'>Kept close</p>
          <h1>Your wishlist</h1>
          <p className='collection-intro'>A place for the pieces you would love to make your own.</p>
        </div>
        {!productsLoading && !productsError && (
          <p className='collection-count' aria-live='polite'>
            {savedProducts.length} {savedProducts.length === 1 ? 'piece' : 'pieces'}
          </p>
        )}
      </header>

      {productsError ? (
        <div className='collection-state' role='alert'>
          <h2>We couldn’t load your wishlist.</h2>
          <p>{productsError}</p>
        </div>
      ) : productsLoading ? (
        <div className='products-grid' aria-label='Loading wishlist' aria-busy='true'>
          {Array.from({ length: 4 }, (_, index) => <div key={index} className='product-skeleton' />)}
        </div>
      ) : savedProducts.length ? (
        <div className='products-grid wishlist-grid'>
          {savedProducts.map((item) => (
            <ProductItem key={item._id} id={item._id} name={item.name} price={item.price} image={item.image} enableQuickAdd />
          ))}
        </div>
      ) : (
        <div className='collection-state'>
          <h2>Your saved pieces will be here.</h2>
          <p>Tap the heart on anything you love and it will be waiting here when you return.</p>
          <Link to='/collection' className='text-action'>Explore the collection</Link>
        </div>
      )}
    </main>
  )
}

export default Wishlist
