import React, { useContext, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShopContext } from '../context/shop-context'
import RelatedProducts from '../components/RelatedProducts'

const Product = () => {
  const { productId } = useParams()
  return <ProductDetails key={productId} productId={productId} />
}

const ProductDetails = ({ productId }) => {
  const { products, productsLoading, productsError, getProductsData, currency, addToCart, navigate } = useContext(ShopContext)
  const productData = products.find((item) => item._id === productId)
  const productImages = Array.isArray(productData?.image)
    ? productData.image.filter((image) => typeof image === 'string' && image)
    : typeof productData?.image === 'string' && productData.image
      ? [productData.image]
      : []
  const [selectedImage, setSelectedImage] = useState('')
  const [unavailableImage, setUnavailableImage] = useState('')
  const [size, setSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const image = productImages.includes(selectedImage) ? selectedImage : productImages[0]
  const sizes = Array.isArray(productData?.sizes) ? productData.sizes : []

  const handleAddToBag = async () => {
    if (adding) return
    setAdding(true)
    try {
      await addToCart(productData._id, size, quantity)
    } finally {
      setAdding(false)
    }
  }

  const handleBuyNow = async () => {
    if (adding) return
    setAdding(true)
    try {
      if (await addToCart(productData._id, size, quantity)) {
        navigate('/place-order')
      }
    } finally {
      setAdding(false)
    }
  }

  if (!productData) {
    return (
      <div className='collection-state product-load-state' role={productsError ? 'alert' : 'status'}>
        {productsLoading ? (
          <p>Loading this piece…</p>
        ) : productsError ? (
          <>
            <h2>We couldn’t load this piece.</h2>
            <p>{productsError}</p>
            <button type='button' className='text-action' onClick={getProductsData}>Try again</button>
          </>
        ) : (
          <>
            <h2>Piece not found.</h2>
            <p>It may have moved on. Explore the current collection to find something new.</p>
            <Link to='/collection' className='text-action'>Explore the collection</Link>
          </>
        )}
      </div>
    )
  }

  return (
    <main className='product-detail'>
      <div className='product-detail-grid'>
        <div className='product-gallery'>
          <div className='product-thumbnails' aria-label='Product images'>
            {productImages.map((item, index) => (
              <button
                type='button'
                onClick={() => setSelectedImage(item)}
                key={`${item}-${index}`}
                className={(image === item && selectedImage) || (!selectedImage && index === 0) ? 'is-selected' : ''}
                aria-label={`View image ${index + 1} of ${productData.name}`}
                aria-pressed={image === item}
              >
                <img src={item} alt='' loading='lazy' decoding='async' />
              </button>
            ))}
          </div>
          {image ? (
            unavailableImage === image ? (
              <div className='product-main-image product-image-unavailable' role='img' aria-label={`${productData.name}: image unavailable`}>
                Image unavailable
              </div>
            ) : (
              <img className='product-main-image' src={image} alt={productData.name} fetchPriority='high' onError={() => setUnavailableImage(image)} />
            )
          ) : (
            <div className='product-main-image' role='img' aria-label='Product image unavailable' />
          )}
        </div>

        <section className='product-information' aria-labelledby='product-title'>
          <p className='product-category'>{productData.category} / {productData.subCategory}</p>
          <h1 id='product-title'>{productData.name}</h1>
          <p className='product-price'>{currency}{Number(productData.price).toLocaleString()}</p>
          {productData.color && <p className='product-color-label'>Colour · {productData.color}</p>}
          {productData.description && <p className='product-description'>{productData.description}</p>}
          {Number.isSafeInteger(productData.stock) && (
            <p className='product-stock-status' role='status'>
              {productData.stock > 0 ? `${productData.stock} available` : 'Currently out of stock'}
            </p>
          )}

          <div className='product-size-area'>
            <div className='product-size-heading'>
              <span>Select size</span>
              {size && <span>Selected: {size}</span>}
            </div>
            <div className='product-sizes'>
              {sizes.map((item) => (
                <button
                  type='button'
                  onClick={() => setSize(item)}
                  className={item === size ? 'is-selected' : ''}
                  key={item}
                  aria-pressed={item === size}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <label className='product-quantity-control'>
            <span>Quantity</span>
            <input
              type='number'
              min='1'
              max={Number.isSafeInteger(productData.stock) ? Math.max(1, Math.min(productData.stock, 50)) : 50}
              value={quantity}
              disabled={Number.isSafeInteger(productData.stock) && productData.stock === 0}
              onChange={(event) => {
                const nextQuantity = Number(event.target.value)
                if (Number.isSafeInteger(nextQuantity) && nextQuantity >= 1 &&
                  !(Number.isSafeInteger(productData.stock) && productData.stock === 0)) {
                  setQuantity(Math.min(nextQuantity, Number.isSafeInteger(productData.stock) ? productData.stock : 50, 50))
                }
              }}
              aria-label={`Quantity for ${productData.name}`}
            />
          </label>

          <button type='button' disabled={adding || (Number.isSafeInteger(productData.stock) && productData.stock === 0)} onClick={handleAddToBag} className='product-add-button'>
            {adding ? 'ADDING…' : Number.isSafeInteger(productData.stock) && productData.stock === 0 ? 'OUT OF STOCK' : 'ADD TO CART'}
          </button>
          <button
            type='button'
            disabled={adding || (Number.isSafeInteger(productData.stock) && productData.stock === 0)}
            onClick={handleBuyNow}
            className='product-buy-button'
          >
            {adding ? 'PLEASE WAIT…' : 'BUY NOW'}
          </button>

          <div className='product-perks'>
            <p>Secure checkout</p>
            <p>Need help? <Link to='/contact'>Contact our team</Link></p>
          </div>
        </section>
      </div>

      {productData.description && (
        <section className='product-description-panel' aria-labelledby='product-description-title'>
          <h2 id='product-description-title'>About this piece</h2>
          <p>{productData.description}</p>
        </section>
      )}
      <RelatedProducts category={productData.category} subCategory={productData.subCategory} />
    </main>
  )
}

export default Product
