import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { assets } from '../assets/assets'
import './Hero.css'

const heroSlides = [
  {
    eyebrow: 'Exclusive curation',
    titleMain: 'Effortless',
    titleAccent: 'modern.',
    description: 'Discover versatile styles crafted from premium fabrics.',
    note: 'Essentials · Everyday wear',
    image: assets.hero_img,
    ctaLink: '/collection'
  },
  {
    eyebrow: 'Winter collection 2026',
    titleMain: 'Embrace the',
    titleAccent: 'cold in style.',
    description: 'Premium jackets and coats designed for warmth and elegance.',
    note: 'Winter edit · Limited drop',
    image: assets.hero_img2,
    ctaLink: '/collection'
  },
  {
    eyebrow: 'The new season edit',
    titleMain: 'Style that',
    titleAccent: 'feels like you.',
    description: 'Thoughtful pieces for the everyday, and everything beyond it.',
    note: 'New season · Made to be worn',
    image: assets.hero_img3,
    ctaLink: '/collection'
  }
]

const Hero = () => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (isPaused || reduceMotion) return undefined

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % heroSlides.length)
    }, 5000)

    return () => clearInterval(interval)
  }, [isPaused, reduceMotion])

  const currentSlide = heroSlides[currentIndex]

  return (
    <section
      className='hero-banner overflow-hidden'
      aria-label='New season collection'
      style={{ perspective: '1200px' }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* বাম পাশের টেক্সট সেকশন (3D অ্যানিমেশনসহ) */}
      <div className='hero-copy flex flex-col justify-between dark:bg-zinc-950/60 dark:text-gray-100'>
        <AnimatePresence mode='wait'>
          <motion.div
            key={`copy-${currentIndex}`}
            initial={reduceMotion ? false : { opacity: 0, y: 25, rotateX: -15 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: -20, rotateX: 15 }}
            transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
            className='hero-copy-content'
          >
            <p className='hero-eyebrow'>
              <span aria-hidden='true' />
              {currentSlide.eyebrow}
            </p>
            <h1 className='hero-title'>
              {[currentSlide.titleMain, currentSlide.titleAccent].map((line, lineIndex) => {
                const words = line.split(' ')
                return (
                  <span className={`hero-title-line${lineIndex ? ' hero-title-accent' : ''}`} key={`${currentIndex}-${lineIndex}`}>
                    {words.map((word, wordIndex) => (
                      <motion.span
                        className='hero-word'
                        key={`${word}-${wordIndex}`}
                        initial={reduceMotion ? false : { opacity: 0, y: '110%', rotateX: -32 }}
                        animate={{ opacity: 1, y: 0, rotateX: 0 }}
                        transition={{ duration: reduceMotion ? 0 : 0.62, delay: reduceMotion ? 0 : 0.12 + (lineIndex * 0.18) + wordIndex * 0.075, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {word}{wordIndex < words.length - 1 ? '\u00a0' : ''}
                      </motion.span>
                    ))}
                  </span>
                )
              })}
            </h1>
            <motion.p
              className='hero-description'
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.35 }}
            >
              {currentSlide.description}
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.42 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              className='inline-block'
            >
              <Link className='hero-cta' to={currentSlide.ctaLink}>
                Explore the collection
                <svg aria-hidden='true' viewBox='0 0 24 24' fill='none'>
                  <path d='M4.5 12h14m-6-6 6 6-6 6' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round' />
                </svg>
              </Link>
            </motion.div>

            <p className='hero-note'>{currentSlide.note}</p>
          </motion.div>
        </AnimatePresence>

        {/* স্লাইড ইনডিকেটর ডটস — একদম নিচে বাম দিকে */}
        <div className='flex items-center gap-2 pt-6 mt-auto'>
          {heroSlides.map((_, idx) => (
            <button
              type='button'
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                currentIndex === idx
                  ? 'w-7 bg-white'
                  : 'w-2 bg-white/40 hover:bg-white/70'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      <div className='hero-image-wrap'>
        <AnimatePresence mode='wait'>
          <motion.img
            key={`img-${currentIndex}`}
            src={currentSlide.image}
            initial={reduceMotion ? false : { opacity: 0, scale: 1.08, clipPath: 'inset(0 12% 0 0)' }}
            animate={{ opacity: 1, scale: 1, clipPath: 'inset(0 0% 0 0)' }}
            exit={{ opacity: 0, scale: 1.015 }}
            transition={{ duration: reduceMotion ? 0 : 0.95, ease: [0.22, 1, 0.36, 1] }}
            className='hero-image w-full h-full object-cover'
            width='1672'
            height='941'
            fetchPriority='high'
            alt='Fashion models wearing pieces from the new season collection'
          />
        </AnimatePresence>
        <span className='hero-image-caption'>AVERON — THE NEW EDIT</span>
      </div>
    </section>
  )
}

export default Hero