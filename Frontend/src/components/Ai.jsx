import React, { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ShopContext } from '../context/shop-context'
import {
  ASSISTANT_QUICK_QUESTIONS,
  ASSISTANT_WELCOME,
  getCatalogReply,
  isOrderTrackingQuestion,
} from '../utils/catalogAssistant'

const HISTORY_KEY = 'averon-shopping-assistant-history'
const welcomeMessage = () => ({ id: 'welcome', sender: 'assistant', text: ASSISTANT_WELCOME })

const initialMessages = () => {
  if (typeof window === 'undefined') return [welcomeMessage()]

  try {
    const saved = JSON.parse(window.sessionStorage.getItem(HISTORY_KEY) || '[]')
    if (Array.isArray(saved) && saved.every((message) =>
      message &&
      typeof message.id === 'string' &&
      ['assistant', 'user'].includes(message.sender) &&
      typeof message.text === 'string'
    )) {
      const safeHistory = saved.filter((message) =>
        message.id !== 'welcome' &&
        !message.private &&
        !Array.isArray(message.orders) &&
        !isOrderTrackingQuestion(message.text)
      )
      return safeHistory.length ? safeHistory : [welcomeMessage()]
    }
  } catch (error) {
    console.warn('Unable to restore shopping assistant history.', error)
  }

  return [welcomeMessage()]
}

const createMessage = (message) => ({
  ...message,
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
})

const Ai = () => {
  const {
    products,
    productsLoading,
    productsError,
    currency,
    getCartCount,
    getCartAmount,
    addToCart,
    updateQuantity,
    cartItems,
    wishlistItems,
    toggleWishlist,
    token,
    backendUrl,
  } = useContext(ShopContext)
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState(initialMessages)
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [selectedSizes, setSelectedSizes] = useState({})
  const [addingProductId, setAddingProductId] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [voiceSupported] = useState(() =>
    typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  )
  const [voiceError, setVoiceError] = useState('')
  const reduceMotion = useReducedMotion()
  const chatBodyRef = useRef(null)
  const inputRef = useRef(null)
  const timerRef = useRef(null)
  const recognitionRef = useRef(null)
  const sendMessageRef = useRef(() => {})
  const chatGenerationRef = useRef(0)

  useEffect(() => {
    try {
      const safeHistory = messages.filter((message) => !message.private && !message.orders)
      window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(safeHistory.slice(-40)))
    } catch (error) {
      console.warn('Unable to save shopping assistant history.', error)
    }
  }, [messages])

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight
    }
  }, [messages, isTyping])

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isOpen])

  useEffect(() => () => {
    chatGenerationRef.current += 1
    window.clearTimeout(timerRef.current)
    recognitionRef.current?.stop()
  }, [])

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return undefined

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.lang = 'en-US'
    recognition.onstart = () => {
      setIsListening(true)
      setVoiceError('')
    }
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      if (transcript) sendMessageRef.current(transcript)
    }
    recognition.onerror = (event) => {
      setIsListening(false)
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setVoiceError('Voice input is unavailable. Please type your question.')
      }
    }
    recognition.onend = () => setIsListening(false)
    recognitionRef.current = recognition

    return () => {
      recognition.stop()
      recognitionRef.current = null
    }
  }, [])

  const getReply = useCallback((question, history) => getCatalogReply(question, {
    products,
    productsLoading,
    productsError,
    currency,
    cartCount: getCartCount(),
    cartAmount: getCartAmount(),
    cartItems,
    token,
    backendUrl,
    history,
  }), [
    backendUrl,
    cartItems,
    currency,
    getCartAmount,
    getCartCount,
    products,
    productsError,
    productsLoading,
    token,
  ])

  const handleUserMessage = useCallback((rawMessage) => {
    const text = rawMessage.trim()
    if (!text || isTyping) return

    const privateQuestion = isOrderTrackingQuestion(text)
    setMessages((current) => [...current, createMessage({ sender: 'user', text, private: privateQuestion })].slice(-40))
    setInputValue('')
    setVoiceError('')
    setIsTyping(true)
    window.clearTimeout(timerRef.current)
    const requestGeneration = chatGenerationRef.current
    timerRef.current = window.setTimeout(async () => {
      try {
        const reply = await getReply(text, messages)
        if (requestGeneration !== chatGenerationRef.current) return
        setMessages((current) => [...current, createMessage({
          sender: 'assistant',
          ...reply,
          private: privateQuestion || reply.private,
        })].slice(-40))
      } catch (error) {
        if (requestGeneration !== chatGenerationRef.current) return
        console.error('Unable to respond to the shopping assistant request.', error.message)
        setMessages((current) => [...current, createMessage({
          sender: 'assistant',
          text: 'I couldn’t complete that request. Please try again or use the relevant store page.',
          private: privateQuestion,
        })].slice(-40))
      } finally {
        if (requestGeneration === chatGenerationRef.current) setIsTyping(false)
      }
    }, reduceMotion ? 0 : 420)
  }, [getReply, isTyping, messages, reduceMotion])

  useEffect(() => {
    sendMessageRef.current = handleUserMessage
  }, [handleUserMessage])

  const handleSubmit = (event) => {
    event.preventDefault()
    handleUserMessage(inputValue)
  }

  const startVoiceInput = () => {
    if (!recognitionRef.current) return
    try {
      recognitionRef.current.start()
    } catch (error) {
      if (error.name !== 'InvalidStateError') {
        console.error('Unable to start voice input.', error)
        setVoiceError('Voice input could not start. Please type your question.')
      }
    }
  }

  const productById = (id) => products.find((product) => product._id === id)

  const clearChat = () => {
    chatGenerationRef.current += 1
    window.clearTimeout(timerRef.current)
    setIsTyping(false)
    setInputValue('')
    setMessages([welcomeMessage()])
    try {
      window.sessionStorage.removeItem(HISTORY_KEY)
    } catch (error) {
      console.warn('Unable to clear shopping assistant history.', error)
    }
  }

  const handleAddToCart = async (product) => {
    const size = selectedSizes[product._id]
    if (!size || addingProductId) return

    const requestGeneration = chatGenerationRef.current
    setAddingProductId(product._id)
    try {
      const added = await addToCart(product._id, size)
      if (added && requestGeneration === chatGenerationRef.current) {
        setMessages((current) => [...current, createMessage({
          sender: 'assistant',
          text: `${product.name} in size ${size} was added to your cart.`,
        })].slice(-40))
      }
    } catch (error) {
      if (requestGeneration !== chatGenerationRef.current) return
      console.error('Unable to add the selected product from the shopping assistant.', error.message)
      setMessages((current) => [...current, createMessage({
        sender: 'assistant',
        text: 'I couldn’t add that piece. Please try again from its product page.',
      })].slice(-40))
    } finally {
      setAddingProductId('')
    }
  }

  const handleWishlistAction = (product) => {
    const isSaved = wishlistItems.includes(product._id)
    toggleWishlist(product._id)
    setMessages((current) => [...current, createMessage({
      sender: 'assistant',
      text: isSaved
        ? `${product.name} was removed from your Wishlist.`
        : `${product.name} was saved to your Wishlist.`,
    })].slice(-40))
  }

  const handleRemoveFromCart = async (product) => {
    const sizes = Object.entries(cartItems[product._id] || {})
      .filter(([, quantity]) => Number(quantity) > 0)
      .map(([size]) => size)

    if (!sizes.length || addingProductId) return

    setAddingProductId(product._id)
    try {
      const results = await Promise.all(sizes.map((size) => updateQuantity(product._id, size, 0)))
      if (results.every(Boolean)) {
        setMessages((current) => [...current, createMessage({
          sender: 'assistant',
          text: `${product.name} was removed from your cart.`,
        })].slice(-40))
      } else {
        setMessages((current) => [...current, createMessage({
          sender: 'assistant',
          text: 'I couldn’t remove that piece completely. Please verify your Cart page.',
        })].slice(-40))
      }
    } catch (error) {
      console.error('Unable to remove the selected product from the shopping assistant.', error.message)
      setMessages((current) => [...current, createMessage({
        sender: 'assistant',
        text: 'I couldn’t remove that piece. Please try again from your Cart page.',
      })].slice(-40))
    } finally {
      setAddingProductId('')
    }
  }

  return (
    <div className='averon-chatbot'>
      <AnimatePresence>
        {isOpen && (
          <motion.section
            className='chat-panel'
            role='dialog'
            aria-label='AVERON shopping assistant'
            initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className='chat-header'>
              <span className='chat-monogram' aria-hidden='true'>A</span>
              <div>
                <h2>AVERON assistant</h2>
                <p>Live catalog · Account support</p>
              </div>
              <button type='button' className='chat-clear' onClick={clearChat}>Clear chat</button>
              <button type='button' className='chat-close' onClick={() => setIsOpen(false)} aria-label='Close assistant'>×</button>
            </header>

            <div className='chat-messages' ref={chatBodyRef} role='log' aria-live='polite' aria-relevant='additions'>
              {messages.map((message) => (
                <div className={`chat-message chat-message-${message.sender}`} key={message.id}>
                  <p>{message.text}</p>
                  {message.orders?.length > 0 && (
                    <div className='chat-order-list'>
                      {message.orders.map((order) => (
                        <article className='chat-order' key={order.id}>
                          <strong>Order #{order.id}</strong>
                          <span>{order.status}</span>
                          <small>
                            {order.date ? new Date(order.date).toLocaleDateString() : 'Date unavailable'}
                            {` · ${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}`}
                          </small>
                          <strong>{currency}{Number(order.amount).toLocaleString('en-IN')}</strong>
                        </article>
                      ))}
                    </div>
                  )}
                  {message.productIds?.length > 0 && (
                    <div className='chat-product-list'>
                      {message.productIds.map((id) => {
                        const product = productById(id)
                        if (!product) return null
                        const image = Array.isArray(product.image) ? product.image[0] : product.image
                        return (
                          <div className='chat-product-card' key={product._id}>
                            <Link className='chat-product' to={`/product/${product._id}`}>
                              {image && <img src={image} alt='' loading='lazy' decoding='async' />}
                              <span>
                                <strong>{product.name}</strong>
                                <small>{currency}{Number(product.price).toLocaleString('en-IN')}</small>
                              </span>
                              <span aria-hidden='true'>↗</span>
                            </Link>
                            {message.showDetails && (
                              <p className='chat-product-details'>
                                {[product.category, product.subCategory, product.color].filter(Boolean).join(' · ')}
                              </p>
                            )}
                            {message.allowCartAction && (
                              <div className='chat-product-actions'>
                                <label className='sr-only' htmlFor={`chat-size-${message.id}-${product._id}`}>
                                  Choose a size for {product.name}
                                </label>
                                <select
                                  id={`chat-size-${message.id}-${product._id}`}
                                  value={selectedSizes[product._id] || ''}
                                  onChange={(event) => setSelectedSizes((current) => ({
                                    ...current,
                                    [product._id]: event.target.value,
                                  }))}
                                  disabled={!product.sizes?.length || Boolean(addingProductId)}
                                >
                                  <option value=''>Choose size</option>
                                  {product.sizes?.map((size) => <option value={size} key={size}>{size}</option>)}
                                </select>
                                <button
                                  type='button'
                                  onClick={() => handleAddToCart(product)}
                                  disabled={!selectedSizes[product._id] || Boolean(addingProductId) || !product.sizes?.length}
                                >
                                  {addingProductId === product._id ? 'Adding…' : 'Add to Cart'}
                                </button>
                              </div>
                            )}
                            {message.allowWishlistAction && (
                              <button
                                type='button'
                                className='chat-wishlist-action'
                                onClick={() => handleWishlistAction(product)}
                              >
                                {wishlistItems.includes(product._id) ? 'Remove from Wishlist' : 'Save to Wishlist'}
                              </button>
                            )}
                            {message.allowCartRemoval && (
                              <button
                                type='button'
                                className='chat-wishlist-action'
                                onClick={() => handleRemoveFromCart(product)}
                                disabled={Boolean(addingProductId)}
                              >
                                {addingProductId === product._id ? 'Removing…' : 'Remove from Cart'}
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {message.action && (
                    <Link
                      className='chat-action'
                      to={message.action.to}
                      state={message.action.state}
                    >
                      {message.action.label}<span aria-hidden='true'> →</span>
                    </Link>
                  )}
                </div>
              ))}

              {messages.length <= 1 && (
                <div className='chat-suggestions' aria-label='Suggested questions'>
                  {ASSISTANT_QUICK_QUESTIONS.map((question) => (
                    <button type='button' key={question} onClick={() => handleUserMessage(question)} disabled={isTyping}>
                      {question}<span aria-hidden='true'>↗</span>
                    </button>
                  ))}
                </div>
              )}

              {isTyping && (
                <div className='chat-typing' role='status' aria-label='Assistant is responding'>
                  <span /><span /><span />
                </div>
              )}
            </div>

            <form className='chat-composer' onSubmit={handleSubmit}>
              {voiceSupported && (
                <button
                  type='button'
                  className={`chat-voice${isListening ? ' is-listening' : ''}`}
                  onClick={startVoiceInput}
                  aria-label={isListening ? 'Listening for a question' : 'Use voice input'}
                  title='Use voice input'
                >
                  <svg viewBox='0 0 24 24' fill='none' aria-hidden='true'>
                    <rect x='9' y='3' width='6' height='12' rx='3' stroke='currentColor' strokeWidth='1.5' />
                    <path d='M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-3 0h6' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' />
                  </svg>
                </button>
              )}
              <label className='sr-only' htmlFor='averon-chat-input'>Ask about the collection</label>
              <input
                id='averon-chat-input'
                ref={inputRef}
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                placeholder='Ask about the collection…'
                autoComplete='off'
              />
              <button className='chat-send' type='submit' disabled={!inputValue.trim() || isTyping} aria-label='Send message'>
                <svg viewBox='0 0 24 24' fill='none' aria-hidden='true'>
                  <path d='M4 12h15m-6-6 6 6-6 6' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round' />
                </svg>
              </button>
            </form>
            <p className='chat-disclaimer' aria-live='polite'>
              {voiceError || (productsError
                ? 'Live catalog is unavailable · AI service is not connected'
                : 'Live catalog + signed-in order lookup · AI service is not connected')}
            </p>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type='button'
        className='chat-launcher'
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close AVERON assistant' : 'Open AVERON assistant'}
        aria-expanded={isOpen}
      >
        {isOpen ? <span aria-hidden='true'>×</span> : <span aria-hidden='true'>A</span>}
      </button>
    </div>
  )
}

export default Ai
