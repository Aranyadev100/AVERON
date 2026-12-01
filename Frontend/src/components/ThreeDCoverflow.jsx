import React, { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ShopContext } from '../context/shop-context'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

const subscribeToReducedMotion = (onChange) => {
  const mediaQuery = window.matchMedia(reducedMotionQuery)
  mediaQuery.addEventListener('change', onChange)
  return () => mediaQuery.removeEventListener('change', onChange)
}

const getReducedMotionSnapshot = () => window.matchMedia(reducedMotionQuery).matches

const usePrefersReducedMotion = () => useSyncExternalStore(
  subscribeToReducedMotion,
  getReducedMotionSnapshot,
  () => false
)

const SpotlightImage = ({ src, alt, visible }) => {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return <span className='spotlight-image-unavailable'>Image unavailable</span>
  }

  return (
    <>
      {!loaded && <span className='spotlight-image-placeholder' aria-hidden='true' />}
      <img
        src={src}
        alt={alt}
        loading={visible ? 'eager' : 'lazy'}
        decoding='async'
        draggable='false'
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={loaded ? 'is-loaded' : ''}
      />
    </>
  )
}

const ThreeDCoverflow = ({ title = 'In The Spotlight', subtitle = 'The AVERON edit', itemsList = null, autoPlay = true, intervalMs = 7000 }) => {
  const { products, currency } = useContext(ShopContext)
  const reduceMotion = usePrefersReducedMotion()
  const stageRef = useRef(null)
  const touchStartX = useRef(null)
  const [stageWidth, setStageWidth] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const items = useMemo(() => {
    const source = Array.isArray(itemsList) && itemsList.length > 0 ? itemsList : products
    return Array.isArray(source) ? source.slice(0, 7) : []
  }, [itemsList, products])

  const safeIndex = items.length ? activeIndex % items.length : 0
  const sideOffset = Math.min(360, Math.max(120, stageWidth * 0.34))

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined

    const updateWidth = () => setStageWidth(stage.getBoundingClientRect().width)
    updateWidth()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth)
      observer.observe(stage)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', updateWidth)
    return () => window.removeEventListener('resize', updateWidth)
  }, [items.length])

  useEffect(() => {
    if (!autoPlay || reduceMotion || isPaused || items.length <= 1) return undefined

    const timer = setInterval(() => {
      setActiveIndex((index) => (index + 1) % items.length)
    }, intervalMs)

    return () => clearInterval(timer)
  }, [autoPlay, isPaused, intervalMs, items.length, reduceMotion])

  if (!items.length) return null

  const goTo = (index) => {
    setActiveIndex((index + items.length) % items.length)
  }

  const goBy = (direction) => goTo(safeIndex + direction)

  const getOffset = (index) => {
    let offset = index - safeIndex
    const midpoint = Math.floor(items.length / 2)
    if (offset > midpoint) offset -= items.length
    if (offset < -midpoint) offset += items.length
    return offset
  }

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return
    const distance = event.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(distance) > 45) goBy(distance < 0 ? 1 : -1)
    touchStartX.current = null
  }

  return (
    <section
      className='home-spotlight'
      aria-label={title}
      aria-roledescription='carousel'
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <header className='spotlight-heading'>
        <div>
          <p className='eyebrow'>{subtitle}</p>
          <h2>{title}</h2>
        </div>
        <div className='spotlight-controls'>
          <span aria-live='polite'>
            {String(safeIndex + 1).padStart(2, '0')} <span aria-hidden='true'>/</span> {String(items.length).padStart(2, '0')}
          </span>
          <button type='button' onClick={() => goBy(-1)} aria-label='Previous featured product'>←</button>
          <button type='button' onClick={() => goBy(1)} aria-label='Next featured product'>→</button>
        </div>
      </header>

      <div
        className='spotlight-stage'
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        aria-live='polite'
      >
        <div className='spotlight-stage-inner'>
          {items.map((product, index) => {
            const offset = getOffset(index)
            const isCenter = offset === 0
            const isVisible = Math.abs(offset) <= 1
            const productImage = Array.isArray(product.image) ? product.image[0] : product.image

            return (
              <motion.article
                key={product._id}
                className={`spotlight-card${isCenter ? ' is-center' : ' is-side'}`}
                initial={false}
                animate={{
                  x: offset * sideOffset,
                  z: isCenter ? 90 : -90,
                  rotateY: offset < 0 ? 14 : offset > 0 ? -14 : 0,
                  scale: isCenter ? 1 : 0.86,
                  opacity: isVisible ? isCenter ? 1 : 0.62 : 0,
                }}
                transition={reduceMotion
                  ? { duration: 0 }
                  : { type: 'tween', duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  zIndex: isCenter ? 3 : 2,
                  pointerEvents: isVisible ? 'auto' : 'none',
                  visibility: isVisible ? 'visible' : 'hidden',
                }}
                aria-label={`${product.name}${isCenter ? ', featured product' : ''}`}
                aria-current={isCenter ? 'true' : undefined}
              >
                <div className='spotlight-card-image'>
                  <SpotlightImage key={productImage || 'no-image'} src={productImage} alt={product.name} visible={isVisible} />
                  {!isCenter && (
                    <button
                      type='button'
                      className='spotlight-card-select'
                      onClick={() => goTo(index)}
                      aria-label={`Feature ${product.name}`}
                    />
                  )}
                </div>
                <div className='spotlight-card-details'>
                  <div className='spotlight-product-info'>
                    <h3>{product.name}</h3>
                    <p>{currency}{Number(product.price).toLocaleString('en-IN')}</p>
                  </div>
                  {isCenter && (
                    <Link to={`/product/${product._id}`} className='spotlight-view-button'>
                      View Product <span aria-hidden='true'>↗</span>
                    </Link>
                  )}
                </div>
              </motion.article>
            )
          })}
        </div>
      </div>

      <nav className='spotlight-pagination' aria-label='Choose a featured product'>
        {items.map((product, index) => (
          <button
            key={product._id}
            type='button'
            className={index === safeIndex ? 'is-active' : ''}
            onClick={() => goTo(index)}
            aria-label={`Show ${product.name}`}
            aria-current={index === safeIndex ? 'true' : undefined}
          />
        ))}
      </nav>
    </section>
  )
}

export default ThreeDCoverflow
