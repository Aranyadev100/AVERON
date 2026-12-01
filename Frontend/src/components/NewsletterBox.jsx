import React from 'react'

const NewsletterBox = () => {
    const onSubmitHandler = (event) => {
        event.preventDefault()
        const email = new FormData(event.currentTarget).get('email')
        const subject = 'AVERON newsletter'
        const body = `Please add ${email} to the AVERON mailing list.`
        window.location.href = `mailto:aranyakarak73@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    }

    return (
        <section className='newsletter-box'>
            <h2>A little more AVERON.</h2>
            <p>
                Get in touch to hear about new arrivals and updates.
            </p>
            
            <form onSubmit={onSubmitHandler} className='newsletter-form'>
                <input name='email' aria-label='Your email address' type='email' placeholder='Enter your email address' required />
                <button type='submit'>
                    GET IN TOUCH
                </button>
            </form>
            <p className='newsletter-note'>Your email app will open to send your request.</p>
        </section>
    )
}

export default NewsletterBox