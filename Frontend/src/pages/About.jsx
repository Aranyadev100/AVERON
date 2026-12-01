import React from 'react'
import { assets } from '../assets/assets'
import NewsletterBox from '../components/NewsletterBox'

const About = () => (
  <main className='editorial-page about-page'>
    <header className='editorial-heading'>
      <p className='eyebrow'>A little about us</p>
      <h1>Made for the life you live.</h1>
      <p>Personal style should feel effortless. We’re here for the pieces that make it so.</p>
    </header>

    <section className='about-story'>
      <div className='about-image-frame'>
        <img src={assets.about_img} alt='A thoughtful detail from the AVERON collection' loading='lazy' decoding='async' />
        <span className='image-caption'>AVERON — OUR POINT OF VIEW</span>
      </div>
      <div className='about-copy'>
        <p className='eyebrow'>The AVERON point of view</p>
        <h2>Fewer things. Better feelings.</h2>
        <p>Getting dressed is part of every day. We believe the best wardrobe is one that feels like you: considered, comfortable, and ready to go wherever the day takes you.</p>
        <p>AVERON brings together easy-to-wear fashion with a thoughtful eye for detail. Explore pieces to make your own, wear on repeat, and keep in rotation season after season.</p>
        <div className='about-mission'>
          <span aria-hidden='true'>01</span>
          <div>
            <h3>Our mission</h3>
            <p>Make finding your next favourite feel simple, inspiring, and personal.</p>
          </div>
        </div>
      </div>
    </section>

    <section className='about-values' aria-labelledby='about-values-title'>
      <div className='about-values-heading'>
        <p className='eyebrow'>The details matter</p>
        <h2 id='about-values-title'>A better way to shop.</h2>
      </div>
      <div className='values-grid'>
        <article className='value-card'>
          <span>01</span>
          <h3>Considered curation</h3>
          <p>A focused edit to make discovering a piece you love feel easy.</p>
        </article>
        <article className='value-card'>
          <span>02</span>
          <h3>Made for real life</h3>
          <p>Everyday styles that fit naturally into your own wardrobe.</p>
        </article>
        <article className='value-card'>
          <span>03</span>
          <h3>Here to help</h3>
          <p>Thoughtful support whenever you need a hand with your order.</p>
        </article>
      </div>
    </section>

    <NewsletterBox />
  </main>
)

export default About
