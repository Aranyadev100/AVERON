import React, { useContext, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ShopContext } from '../context/shop-context'
import { assets } from '../assets/assets'
import CartTotal from '../components/CartTotal'

const Cart = () => {
  const { products, currency, cartItems, updateQuantity, navigate } = useContext(ShopContext);
  const cartData = useMemo(() => {
    const tempData = [];
    for (const items in cartItems) {
      for (const item in cartItems[items]) {
        if (cartItems[items][item] > 0) {
          tempData.push({
            _id: items,
            size: item,
            quantity: cartItems[items][item]
          })
        }
      }
    }
    return tempData;
  }, [cartItems])

  return (
    <main className='cart-page'>
      <header className='cart-heading'>
        <p className='eyebrow'>Your considered finds</p>
        <h1>Your Cart</h1>
      </header>

      <section className='cart-items' aria-label='Items in your shopping cart'>
      <div>
        {cartData.length === 0 ? (
          <div className='collection-state' role='status'>
            <h2>Your cart is empty.</h2>
            <p>Explore the collection and add something you love.</p>
            <button type='button' className='text-action' onClick={() => navigate('/collection')}>Explore the collection</button>
          </div>
        ) : cartData.map((item) => {
          const productData = products.find((product) => product._id === item._id);
          if (!productData) return null;
          const productImage = Array.isArray(productData.image) ? productData.image[0] : productData.image;

          return (
            <div key={`${item._id}-${item.size}`} className='cart-line-item py-4 border-t border-b text-gray-700 grid grid-cols-[4fr_0.5fr_0.5fr] sm:grid-cols-[4fr_2fr_0.5fr] items-center gap-4'>
              <div className='flex items-start gap-6'>
                {productImage && <img className='w-16 sm:w-20 aspect-[4/5] object-cover' src={productImage} alt={productData.name} />}
                <div>
                  <p className='text-xs sm:text-lg font-medium'>{productData.name}</p>
                  <div className='flex items-center gap-5 mt-2'>
                    <p>{currency}{productData.price}</p>
                    <p className='px-2 sm:px-3 sm:py-1 border bg-slate-50'>{item.size}</p>
                  </div>
                </div>
              </div>

              {/* Quantity Input */}
              <input
                aria-label={`Quantity for ${productData.name}, size ${item.size}`}
                onChange={(e) => e.target.value === '' ? null : updateQuantity(item._id, item.size, Math.max(1, Math.min(50, Number(e.target.value))))}
                className='border max-w-10 sm:max-w-20 px-1 sm:px-2 py-1' 
                type="number" 
                min={1}
                max={50}
                value={item.quantity}
              />
              
              {/* Delete Icon */}
              <button type='button' onClick={() => updateQuantity(item._id, item.size, 0)} className='mr-4' aria-label={`Remove ${productData.name} from cart`}>
                <img className='w-4 sm:w-5' src={assets.bin_icon} alt="" />
              </button>
            </div>
          )
        })}
      </div>
      </section>

      <div className='cart-summary-wrap'>
        <div className='cart-summary'>
           <CartTotal />
           <div className='cart-actions'>
              <button disabled={cartData.length === 0} onClick={() => navigate('/place-order')} className='cart-checkout-button' type='button'>Proceed to checkout <span aria-hidden='true'>→</span></button>
              <Link to='/collection' className='text-action'>Continue shopping</Link>
           </div>
        </div>
      </div>

    </main>
  )
}

export default Cart