import React, { useContext, useRef, useState } from 'react'
import Title from '../components/Title'
import CartTotal from '../components/CartTotal'
import DeliveryMapPicker from '../components/DeliveryMapPicker'
import { assets } from '../assets/assets'
import { ShopContext } from '../context/shop-context'
import axios from 'axios'
import { toast } from '../utils/notifications'
import { useLocation } from 'react-router-dom'

let razorpayScriptPromise

const loadRazorpayScript = () => {
  if (window.Razorpay) return Promise.resolve()
  if (razorpayScriptPromise) return razorpayScriptPromise

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => {
      if (window.Razorpay) {
        resolve()
      } else {
        razorpayScriptPromise = undefined
        script.remove()
        reject(new Error('Razorpay checkout could not be initialized. Please try again.'))
      }
    }
    script.onerror = () => {
      razorpayScriptPromise = undefined
      script.remove()
      reject(new Error('Razorpay checkout could not be loaded. Check your connection and try again.'))
    }
    document.head.appendChild(script)
  })

  return razorpayScriptPromise
}

const PlaceOrder = () => {
  const location = useLocation()

  const [method, setMethod] = useState('cod');
  const [submitting, setSubmitting] = useState(false)
  const { navigate, backendUrl, token, cartItems, setCartItems, getCartAmount, delivery_fee, products } = useContext(ShopContext);
  const idempotencyKey = useRef(crypto.randomUUID())

  const [formData, setFormData] = useState(() => {
    const emptyFormData = {
      firstName: '',
      lastName: '',
      email: '',
      street: '',
      city: '',
      state: '',
      zipcode: '',
      country: '',
      phone: ''
    }
    const restoredFormData = location.state?.formData

    if (!restoredFormData || typeof restoredFormData !== 'object' || Array.isArray(restoredFormData)) {
      return emptyFormData
    }

    return Object.fromEntries(
      Object.entries(emptyFormData).map(([field, value]) => [
        field,
        typeof restoredFormData[field] === 'string' ? restoredFormData[field] : value
      ])
    )
  })

  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setFormData(data => ({ ...data, [name]: value }))
  }

  const handleMapAddressSelect = (addressFields) => {
    setFormData((prev) => ({
      ...prev,
      ...addressFields,
    }))
  }

  // Razorpay Payment Window Open Handler
  const initPay = (order) => {
    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      name: 'Order Payment',
      description: 'E-commerce Payment',
      order_id: order.id,
      receipt: order.receipt,
      handler: async (response) => {
        try {
          const { data } = await axios.post(backendUrl + '/api/order/verifyRazorpay', response, { headers: { token } })
          if (data.success) {
            setCartItems({})
            navigate('/orders')
          } else {
            toast.error(data.message)
          }
        } catch (error) {
          toast.error(error.response?.data?.message || error.message)
        }
      }
    }
    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  const onSubmitHandler = async (event) => {
    event.preventDefault()
    if (!token) {
      navigate('/login', { state: { from: '/place-order', formData } })
      return
    }
    if (getCartAmount() <= 0) {
      toast.error('Your cart is empty')
      navigate('/cart')
      return
    }
    if (submitting) return
    setSubmitting(true)
    try {
      let orderItems = [];

      for (const items in cartItems) {
        for (const item in cartItems[items]) {
          if (cartItems[items][item] > 0) {
            let itemInfo = structuredClone(products.find(product => product._id === items));
            if (itemInfo) {
              itemInfo.size = item;
              itemInfo.quantity = cartItems[items][item];
              orderItems.push(itemInfo)
            }
          }
        }
      }

      let orderData = {
        address: formData,
        items: orderItems,
        amount: getCartAmount() + delivery_fee
      }

      switch (method) {
        case 'cod':
          const response = await axios.post(backendUrl + '/api/order/place', orderData, { headers: { token, 'Idempotency-Key': idempotencyKey.current } })
          if (response.data.success) {
            setCartItems({})
            navigate('/orders')
          } else {
            toast.error(response.data.message)
          }
          break;

        case 'stripe':
          const responseStripe = await axios.post(backendUrl + '/api/order/stripe', orderData, { headers: { token, 'Idempotency-Key': idempotencyKey.current } })
          if (responseStripe.data.success) {
            window.location.replace(responseStripe.data.session_url)
          } else {
            toast.error(responseStripe.data.message)
          }
          break;

        case 'razorpay':
          await loadRazorpayScript()
          const responseRazorpay = await axios.post(backendUrl + '/api/order/razorpay', orderData, { headers: { token, 'Idempotency-Key': idempotencyKey.current } })
          if (responseRazorpay.data.success) {
            initPay(responseRazorpay.data.order)
          } else {
            toast.error(responseRazorpay.data.message)
          }
          break;

        default:
          break;
      }

    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className='checkout-shell'>
      <form onSubmit={onSubmitHandler} className='checkout-page flex flex-col sm:flex-row justify-between gap-4 pt-5 sm:pt-14 min-h-[80vh] border-t'>
        {/* ------------- Left Side (Delivery Information) ------------- */}
        <div className='checkout-details flex flex-col gap-4 w-full sm:max-w-[480px]'>
          <div className='text-xl sm:text-2xl my-3'>
            <p className='eyebrow'>Almost yours</p>
            <Title text1={'DELIVERY'} text2={'INFORMATION'} />
          </div>
          <div className='flex gap-3'>
            <input required onChange={onChangeHandler} name='firstName' value={formData.firstName} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="text" autoComplete='given-name' placeholder='First name' aria-label='First name' />
            <input required onChange={onChangeHandler} name='lastName' value={formData.lastName} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="text" autoComplete='family-name' placeholder='Last name' aria-label='Last name' />
          </div>
          <input required onChange={onChangeHandler} name='email' value={formData.email} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="email" autoComplete='email' placeholder='Email address' aria-label='Email address' />

          <DeliveryMapPicker onAddressSelect={handleMapAddressSelect} />

          <input required onChange={onChangeHandler} name='street' value={formData.street} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="text" autoComplete='street-address' placeholder='Street' aria-label='Street address' />
          <div className='flex gap-3'>
            <input required onChange={onChangeHandler} name='city' value={formData.city} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="text" autoComplete='address-level2' placeholder='City' aria-label='City' />
            <input required onChange={onChangeHandler} name='state' value={formData.state} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="text" autoComplete='address-level1' placeholder='State' aria-label='State' />
          </div>
          <div className='flex gap-3'>
            <input required onChange={onChangeHandler} name='zipcode' value={formData.zipcode} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="text" inputMode='numeric' autoComplete='postal-code' placeholder='Zipcode' aria-label='Postal code' />
            <input required onChange={onChangeHandler} name='country' value={formData.country} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="text" autoComplete='country-name' placeholder='Country' aria-label='Country' />
          </div>
          <input required onChange={onChangeHandler} name='phone' value={formData.phone} className='border border-gray-300 rounded py-1.5 px-3.5 w-full' type="tel" autoComplete='tel' placeholder='Phone' aria-label='Phone number' />
        </div>

        {/* ------------- Right Side (Cart Total & Payment) ------------- */}
        <div className='checkout-summary mt-8'>
          <div className='mt-8'>
            <CartTotal />
          </div>

          <div className='checkout-payment mt-12'>
            <Title text1={'PAYMENT'} text2={'METHOD'} />
            <div className='checkout-payment-options' role='radiogroup' aria-label='Payment method'>
              <label className={`checkout-payment-option${method === 'stripe' ? ' is-selected' : ''}`}>
                <input
                  type='radio'
                  name='paymentMethod'
                  value='stripe'
                  checked={method === 'stripe'}
                  onChange={() => setMethod('stripe')}
                />
                <span className='checkout-payment-brand'>
                  <img src={assets.stripe_logo} alt='' />
                  <span>Stripe</span>
                </span>
              </label>

              <label className={`checkout-payment-option${method === 'razorpay' ? ' is-selected' : ''}`}>
                <input
                  type='radio'
                  name='paymentMethod'
                  value='razorpay'
                  checked={method === 'razorpay'}
                  onChange={() => setMethod('razorpay')}
                />
                <span className='checkout-payment-brand'>
                  <img src={assets.razorpay_logo} alt='' />
                  <span>Razorpay</span>
                </span>
              </label>

              <label className={`checkout-payment-option${method === 'cod' ? ' is-selected' : ''}`}>
                <input
                  type='radio'
                  name='paymentMethod'
                  value='cod'
                  checked={method === 'cod'}
                  onChange={() => setMethod('cod')}
                />
                <span className='checkout-payment-brand checkout-payment-cod'>
                  <span>Cash on Delivery</span>
                </span>
              </label>
            </div>

            <div className='w-full text-end mt-8'>
              <button disabled={submitting} type='submit' className='bg-black text-white px-16 py-3 text-sm disabled:opacity-60'>{submitting ? 'PROCESSING…' : 'PLACE ORDER'}</button>
            </div>
          </div>
        </div>
      </form>
    </main>
  )
}

export default PlaceOrder