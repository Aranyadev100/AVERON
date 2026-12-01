import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { toast } from '../utils/notifications'
import { ShopContext } from '../context/shop-context'

const getProductImage = (image) => Array.isArray(image) ? image[0] : image

const Orders = () => {
  const { backendUrl, token, currency, navigate } = useContext(ShopContext)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadOrders = useCallback(async () => {
    if (!token) {
      navigate('/login', { replace: true, state: { from: '/orders' } })
      return
    }

    try {
      const response = await axios.post(`${backendUrl}/api/order/userorders`, {}, { headers: { token } })
      if (!response.data.success || !Array.isArray(response.data.orders)) {
        throw new Error(response.data.message || 'The order service returned an invalid response')
      }
      setLoadError('')
      setOrders(response.data.orders)
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Unable to load your orders'
      setLoadError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [backendUrl, navigate, token])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  return (
    <main className='orders-page'>
      <header className='collection-heading'>
        <div>
          <p className='eyebrow'>Your purchases</p>
          <h1>My orders</h1>
          <p className='collection-intro'>Order details and the latest delivery status, all in one place.</p>
        </div>
        {!loading && !loadError && (
          <p className='collection-count' aria-live='polite'>
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </p>
        )}
      </header>

      {loading ? (
        <div className='collection-state' role='status'>Loading your orders…</div>
      ) : loadError ? (
        <div className='collection-state' role='alert'>
          <h2>We couldn’t load your orders.</h2>
          <p>{loadError}</p>
          <button type='button' className='text-action' onClick={loadOrders}>Try again</button>
        </div>
      ) : orders.length === 0 ? (
        <div className='collection-state'>
          <h2>Your next favourite is waiting.</h2>
          <p>Your orders will appear here after you complete checkout.</p>
          <Link to='/collection' className='text-action'>Explore the collection</Link>
        </div>
      ) : (
        <section className='orders-list' aria-label='Order history'>
          {orders.map((order) => (
            <article className='order-card' key={order._id}>
              <header className='order-card-header'>
                <div>
                  <p className='eyebrow'>Order {String(order._id).slice(-8).toUpperCase()}</p>
                  <p className='order-date'>
                    {order.date ? new Date(order.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Date unavailable'}
                  </p>
                </div>
                <div className='order-status'>
                  <span aria-hidden='true' />
                  <strong>{order.status || 'Order Placed'}</strong>
                </div>
              </header>

              <div className='order-card-summary'>
                <span>{order.items?.length || 0} {(order.items?.length || 0) === 1 ? 'piece' : 'pieces'}</span>
                <span>{order.paymentMethod === 'Stripe' ? 'Card payment' : 'Cash on delivery'}</span>
                <strong>{currency}{Number(order.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>

              <details className='order-details'>
                <summary>View order details</summary>
                <div className='order-items'>
                  {(Array.isArray(order.items) ? order.items : []).map((item, index) => {
                    const image = getProductImage(item.image)
                    return (
                      <div className='order-item' key={`${item.productId}-${item.size}-${index}`}>
                        {image
                          ? <img src={image} alt={item.name || 'Ordered product'} loading='lazy' />
                          : <span className='order-item-image-placeholder' aria-hidden='true' />}
                        <div>
                          <strong>{item.name}</strong>
                          <p>Size {item.size} · Quantity {item.quantity}</p>
                        </div>
                        <span>{currency}{Number(item.price || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    )
                  })}
                </div>
                <div className='order-total-row'>
                  <span>Subtotal</span>
                  <span>{currency}{Number(order.subtotal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className='order-total-row'>
                  <span>Delivery</span>
                  <span>{currency}{Number(order.deliveryCharge || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className='order-total-row is-total'>
                  <strong>Total</strong>
                  <strong>{currency}{Number(order.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                </div>
                <p className='order-payment-status'>Payment {order.payment ? 'received' : 'pending'} · {order.paymentMethod}</p>
              </details>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}

export default Orders
