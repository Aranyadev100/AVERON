import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const Footer = () => (
  <footer className='site-footer'>
    <div className='footer-main'>
      <div className='footer-brand'>
        <Link to='/' className='footer-wordmark' aria-label='AVERON home'>
          <img src={assets.logo} alt='' />
        </Link>
        <p>Thoughtful pieces for the everyday, and everything beyond it. Find your next favourite with AVERON.</p>
      </div>

      <nav className='footer-column' aria-label='The collection'>
        <h2>THE COLLECTION</h2>
        <ul>
          <li><Link to='/collection'>Shop all</Link></li>
          <li><Link to='/collection?category=Women'>Women</Link></li>
          <li><Link to='/collection?category=Men'>Men</Link></li>
          <li><Link to='/collection?sort=latest'>New arrivals</Link></li>
        </ul>
      </nav>

      <nav className='footer-column' aria-label='Customer support'>
        <h2>CLIENT CARE</h2>
        <ul>
          <li><Link to='/contact'>Contact us</Link></li>
          <li><Link to='/orders'>Order status</Link></li>
          <li><Link to='/profile'>My account</Link></li>
        </ul>
      </nav>

      <nav className='footer-column' aria-label='About AVERON'>
        <h2>AVERON</h2>
        <ul>
          <li><Link to='/about'>Our story</Link></li>
          <li><Link to='/contact'>Get in touch</Link></li>
          <li><a href='mailto:aranyakarak73@gmail.com'>Email us</a></li>
        </ul>
      </nav>
    </div>
    <div className='footer-bottom'>© 2026 AVERON. All rights reserved.</div>
  </footer>
)

export default Footer
