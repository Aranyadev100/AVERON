import React from 'react'
import { assets } from '../assets/assets'

const OurPolicy = () => {
  return (
    <section className='policy-row' aria-label='Shopping with AVERON'>
        
        <div>
            <img src={assets.exchange_icon} className='w-12 m-auto mb-5' alt="Exchange Icon" />
            <p className='font-semibold'>Secure checkout</p>
            <p className='text-gray-400'>Choose from the available payment options.</p>
        </div>

        <div>
            <img src={assets.quality_icon} className='w-12 m-auto mb-5' alt="Quality Icon" />
            <p className='font-semibold'>Order updates</p>
            <p className='text-gray-400'>Check the latest status in your account.</p>
        </div>

        <div>
            <img src={assets.support_img} className='w-12 m-auto mb-5' alt="Support Icon" />
            <p className='font-semibold'>Here to help</p>
            <p className='text-gray-400'>Get in touch with our team whenever you need.</p>
        </div>

    </section>
  )
}

export default OurPolicy