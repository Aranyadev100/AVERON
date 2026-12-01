import React, { useContext, useState } from 'react'
import { ShopContext } from '../context/shop-context'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { toast } from '../utils/notifications'

const ProductPhoto = ({ src, alt, className, hideOnError = false }) => {
    const [unavailable, setUnavailable] = useState(false)

    if (unavailable) {
        return hideOnError ? null : (
            <span className='product-card-photo-unavailable' role='img' aria-label={`${alt}: image unavailable`}>
                Image unavailable
            </span>
        )
    }

    return (
        <img
            className={className}
            src={src}
            alt={alt}
            loading='lazy'
            decoding='async'
            onError={() => setUnavailable(true)}
        />
    )
}

const ProductItem = ({ id, image, name, price, enableQuickAdd = false }) => {
    const { currency, products, wishlistItems, toggleWishlist, addToCart } = useContext(ShopContext);
    const [selectedSize, setSelectedSize] = useState('')
    const reduceMotion = useReducedMotion()
    const productImages = [...new Set((Array.isArray(image) ? image : [image])
        .filter((value) => typeof value === 'string' && value.trim()))];
    const productImage = productImages[0];
    const alternateImage = productImages[1];
    const isWishlisted = wishlistItems.includes(id);
    const product = products.find((item) => item._id === id)
    const sizes = Array.isArray(product?.sizes) ? product.sizes : []

    const handleQuickAdd = () => {
        if (!selectedSize) {
            toast.error('Select a size before adding this piece to your cart')
            return
        }
        addToCart(id, selectedSize)
    }

    return (
        <motion.article
            className='product-card group'
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
            <div className='relative'>
                <div className='product-card-image rounded-md overflow-hidden'>
                    <Link className='product-card-image-link' to={`/product/${id}`} aria-label={`View ${name}`}>
                        {productImage ? (
                            <ProductPhoto key={productImage} className='product-card-photo' src={productImage} alt={name || 'Fashion product'} />
                        ) : (
                            <span className='product-card-photo-unavailable' role='img' aria-label={`${name || 'Fashion product'}: image unavailable`}>
                                Image unavailable
                            </span>
                        )}
                        {alternateImage && (
                            <ProductPhoto
                                key={alternateImage}
                                className='product-card-photo product-card-photo-alternate'
                                src={alternateImage}
                                alt=''
                                hideOnError
                            />
                        )}
                        <span className='product-card-quick-view' aria-hidden='true'>View piece</span>
                    </Link>
                </div>

                <button
                    type='button'
                    className={`product-card-wishlist z-10${isWishlisted ? ' is-selected' : ''}`}
                    onClick={() => toggleWishlist(id)}
                    aria-label={isWishlisted ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
                    aria-pressed={isWishlisted}
                >
                    <svg viewBox='0 0 24 24' aria-hidden='true' fill={isWishlisted ? 'currentColor' : 'none'}>
                        <path d='M20.8 8.7c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.7 4.7 0 0 1 12 6.3a4.7 4.7 0 0 1 8.8 2.4Z' stroke='currentColor' strokeWidth='1.5' strokeLinejoin='round' />
                    </svg>
                </button>
            </div>

            <div className='product-card-details'>
                <Link className='product-card-name' to={`/product/${id}`}>{name}</Link>
                <p className='product-card-price'>{currency}{Number(price).toLocaleString()}</p>
            </div>

            {enableQuickAdd && (
                <div className='wishlist-quick-add'>
                    <label>
                        <span className='sr-only'>Select size for {name}</span>
                        <select
                            value={selectedSize}
                            onChange={(event) => setSelectedSize(event.target.value)}
                            aria-label={`Select size for ${name}`}
                            disabled={sizes.length === 0 || (Number.isSafeInteger(product?.stock) && product.stock === 0)}
                        >
                            <option value=''>Choose size</option>
                            {sizes.map((size) => <option value={size} key={size}>{size}</option>)}
                        </select>
                    </label>
                    <button
                        type='button'
                        onClick={handleQuickAdd}
                        disabled={sizes.length === 0 || (Number.isSafeInteger(product?.stock) && product.stock === 0)}
                    >
                        Add to cart
                    </button>
                </div>
            )}
        </motion.article>
    )
}

export default ProductItem