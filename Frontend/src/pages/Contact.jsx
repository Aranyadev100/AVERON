import React, { useContext, useState } from 'react'
import axios from 'axios'
import { assets } from '../assets/assets'
import NewsletterBox from '../components/NewsletterBox'
import { ShopContext } from '../context/shop-context'
import { toast } from '../utils/notifications'

const Contact = () => {
  const { backendUrl } = useContext(ShopContext)
  const [formMessage, setFormMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const name = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const message = String(formData.get('message') || '').trim()
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
      setFormError(true)
      setFormMessage('Please enter your name, a valid email address, and a message.')
      toast.error('Please enter a valid name, email address, and message.')
      return
    }

    if (submitting) return
    setSubmitting(true)
    setFormMessage('')
    try {
      const response = await axios.post(`${backendUrl}/api/contact/message`, { name, email, message })
      if (!response.data.success) {
        throw new Error(response.data.message || 'Unable to send your message')
      }
      form.reset()
      setFormError(false)
      setFormMessage(response.data.message || 'Your message has been received.')
      toast.success(response.data.message || 'Your message has been received.')
    } catch (error) {
      setFormError(true)
      const message = error.response?.data?.message || error.message || 'Unable to send your message.'
      setFormMessage(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className='editorial-page contact-page'>
      <header className='editorial-heading'>
        <p className='eyebrow'>We’re here to help</p>
        <h1>Let’s talk.</h1>
        <p>Questions about an order, a piece, or anything else? We’d love to hear from you.</p>
      </header>

      <section className='contact-layout'>
        <div className='contact-image-frame'>
          <img src={assets.contact_img} alt='A closer look at the AVERON collection' loading='lazy' decoding='async' />
          <span className='image-caption'>A NOTE FROM AVERON</span>
        </div>

        <div className='contact-content'>
          <div className='contact-info'>
            <div className='contact-info-block'>
              <p className='eyebrow'>Get in touch</p>
              <h2>We’re listening.</h2>
              <a href='mailto:aranyakarak73@gmail.com'>aranyakarak73@gmail.com</a>
              <p>For order enquiries, include your order number in your message.</p>
            </div>
          </div>

          <form className='contact-form' onSubmit={onSubmit}>
            <div>
              <p className='eyebrow'>Send us a note</p>
              <h2>How can we help?</h2>
            </div>
            <label>
              Your name
              <input name='name' type='text' autoComplete='name' placeholder='Name' minLength={2} maxLength={100} required />
            </label>
            <label>
              Email address
              <input name='email' type='email' autoComplete='email' placeholder='you@example.com' maxLength={254} required />
            </label>
            <label>
              Message
              <textarea name='message' rows='4' placeholder='Tell us a little more…' minLength={10} maxLength={2000} required />
            </label>
            <button type='submit' className='button-primary' disabled={submitting}>
              {submitting ? 'Sending…' : 'Send message'} <span aria-hidden='true'>↗</span>
            </button>
            {formMessage && (
              <p className={`form-note${formError ? ' is-error' : ''}`} role={formError ? 'alert' : 'status'} aria-live='polite'>
                {formMessage}
              </p>
            )}
          </form>

          <div className='careers-note'>
            <p><strong>Interested in working with us?</strong> Get in touch about careers.</p>
            <a href='mailto:aranyakarak73@gmail.com?subject=Careers%20at%20AVERON'>Say hello <span aria-hidden='true'>↗</span></a>
          </div>
        </div>
      </section>

      {/* Store Location Map Section */}
      <section
        className='my-14 rounded-2xl overflow-hidden border border-gray-200 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-sm'
        aria-label='AVERON studio location map'
      >
        <div className='p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-white/10'>
          <div>
            <p className='eyebrow'>Visit our studio</p>
            <h2 className='text-xl sm:text-2xl font-semibold mt-1 text-gray-900 dark:text-white'>
              AVERON Studio — Kolkata
            </h2>
          </div>

          <a
            href='https://maps.google.com/?q=Park+Street+Kolkata'
            target='_blank'
            rel='noopener noreferrer'
            className='text-xs px-4 py-2 rounded-full bg-black dark:bg-white text-white dark:text-black font-medium hover:opacity-85 transition'
          >
            Open in Google Maps <span aria-hidden='true'>↗</span>
          </a>
        </div>

        <div className='w-full h-[320px] sm:h-[400px]'>
          <iframe
            title='AVERON Studio Location Map'
            src='https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3684.638303979906!2d88.34961337530002!3d22.55521807950406!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a02770f5281140f%3A0x6003a281107c7d1a!2sPark%20St%2C%20Kolkata%2C%20West%20Bengal!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin'
            className='w-full h-full border-0 dark:invert-[90%] dark:hue-rotate-180 dark:contrast-[85%] transition-all duration-300'
            allowFullScreen=''
            loading='lazy'
            referrerPolicy='no-referrer-when-downgrade'
          />
        </div>
      </section>

      <NewsletterBox />
    </main>
  )
}

export default Contact