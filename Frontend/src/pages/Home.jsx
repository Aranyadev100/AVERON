import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import Hero from '../components/Hero'
import LatestCollection from '../components/LatestCollection'
import BestSeller from '../components/BestSeller'
import ThreeDCoverflow from '../components/ThreeDCoverflow'
import OurPolicy from '../components/OurPolicy'
import NewsletterBox from '../components/NewsletterBox'
import { ShopContext } from '../context/shop-context'
import { assets } from '../assets/assets'

const MotionLink = motion.create(Link)

const collectionCards = [
  { category: 'Women', title: 'The women’s edit', note: 'Ease, with a point of view.', image: assets.hero_img2 },
  { category: 'Men', title: 'The men’s edit', note: 'Everyday pieces, considered.', image: assets.hero_img3 },
  { category: 'New Arrivals', title: 'Just arrived', note: 'A fresh perspective on everyday.', image: assets.hero_img, to: '/collection?sort=latest' },
]

const Home = () => {
  const { products, productsLoading } = useContext(ShopContext)
  const reduceMotion = useReducedMotion()
  const latestCount = Math.min(5, Math.ceil(products.length / 2))
  const latestProducts = products.slice(0, latestCount)
  const latestProductIds = new Set(latestProducts.map((item) => item._id))
  const bestSellerProducts = products
    .filter((item) => item.bestseller && !latestProductIds.has(item._id))
    .slice(0, 5)

  const coverflowItems = bestSellerProducts.length > 0 ? bestSellerProducts : latestProducts

  return (
    <main className='home-page'>
      <Hero />
      <section className='home-collections' aria-labelledby='home-collections-title'>
        <div className='home-section-heading'>
          <div>
            <p className='eyebrow'>Find your point of view</p>
            <h2 id='home-collections-title'>Shop the collection</h2>
          </div>
          <Link to='/collection?sort=latest' className='home-text-link'>Discover new arrivals <span aria-hidden='true'>↗</span></Link>
        </div>
        <div className='home-collection-grid'>
          {collectionCards.map(({ category, title, note, image: fallbackImage, to }) => {
            const product = products.find((item) => item.category?.toLowerCase() === category.toLowerCase())
            const image = (Array.isArray(product?.image) ? product.image[0] : product?.image) || fallbackImage
            const count = category === 'New Arrivals'
              ? latestCount
              : products.filter((item) => item.category?.toLowerCase() === category.toLowerCase()).length

            return (
              <MotionLink
                key={category}
                to={to || `/collection?category=${encodeURIComponent(category)}`}
                className={`home-collection-card home-collection-${category.toLowerCase().replace(/\s+/g, '-')}`}
                initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                whileHover={{ y: -4 }}
                transition={{ duration: reduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                {image && <img src={image} alt='' loading='lazy' decoding='async' />}
                <span className='home-collection-overlay' />
                <span className='home-collection-copy'>
                  <span className='home-collection-count'>
                    {productsLoading
                      ? 'Discover the edit'
                      : count
                        ? `${count} ${category === 'New Arrivals' ? 'latest pieces' : count === 1 ? 'piece' : 'pieces'}`
                        : category === 'New Arrivals' ? 'Fresh from AVERON' : 'Explore the edit'}
                  </span>
                  <span className='home-collection-title'>{title}</span>
                  <span className='home-collection-note'>{note}</span>
                  <span className='home-collection-action'>Explore <span aria-hidden='true'>→</span></span>
                </span>
              </MotionLink>
            )
          })}
        </div>
      </section>
      <LatestCollection products={latestProducts} />
      <BestSeller products={bestSellerProducts} />
      <ThreeDCoverflow
        title='In The Spotlight'
        subtitle='The AVERON edit'
        itemsList={coverflowItems}
      />
      <section className='home-promo-banner' aria-label='The AVERON edit'>
        <div>
          <p className='eyebrow'>A wardrobe, made personal</p>
          <h2>Find the pieces<br />you’ll reach for again.</h2>
          <p>Thoughtful style for the everyday, and everything beyond it.</p>
          <Link to='/collection' className='hero-cta'>Shop the edit <span aria-hidden='true'>→</span></Link>
        </div>
      </section>
      <OurPolicy />
      <NewsletterBox />
    </main>
  )
}

export default Home