import React, { useCallback, useContext, useEffect, useState } from 'react'
import { ShopContext } from '../context/shop-context'
import { useLocation, useSearchParams } from 'react-router-dom'
import { toast } from '../utils/notifications'
import axios from 'axios'

const Verify = () => {
    const { token, navigate, setCartItems, backendUrl } = useContext(ShopContext)
    const location = useLocation()
    const [searchParams] = useSearchParams()
    const [message, setMessage] = useState('')

    const orderId = searchParams.get('orderId')
    const cancelled = searchParams.get('cancelled') === 'true'

    const verifyPayment = useCallback(async () => {
        if (cancelled) {
            return
        }
        if (!token) {
            return
        }
        if (!orderId) {
            return
        }
        try {
            const response = await axios.post(backendUrl + '/api/order/verifyStripe', { orderId }, { headers: { token } })

            if (response.data.success) {
                setCartItems({})
                navigate('/orders')
            } else {
                setMessage(response.data.message || 'Payment has not been confirmed yet.')
            }

        } catch (error) {
            const errorMessage = error.response?.data?.message || error.message
            setMessage(errorMessage)
            toast.error(errorMessage)
        }
    }, [backendUrl, cancelled, navigate, orderId, setCartItems, token])

    useEffect(() => {
        verifyPayment()
    }, [verifyPayment])

    return (
        <div role='status' className='min-h-[40vh] flex flex-col items-center justify-center gap-4 text-center'>
            <p>{cancelled ? 'Payment was cancelled. Your order has not been paid.' : !token ? 'Sign in to verify this payment.' : !orderId ? 'The order could not be found.' : message || 'Confirming your payment…'}</p>
            {(cancelled || !token) && <button type='button'             onClick={() => navigate(token ? '/cart' : '/login', token ? undefined : {
              state: { from: `${location.pathname}${location.search}` }
            })} className='border px-5 py-2'>{token ? 'Return to cart' : 'Sign in'}</button>}
            {!cancelled && token && orderId && message && <button type='button' onClick={verifyPayment} className='border px-5 py-2'>Retry verification</button>}
        </div>
    )
}

export default Verify