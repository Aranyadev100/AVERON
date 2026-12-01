import axios from 'axios'

export const ASSISTANT_WELCOME = "Welcome to AVERON! I'm your catalog shopping assistant. I can help you discover collections, compare listed product details, and get shopping support. How can I help?"

export const ASSISTANT_QUICK_QUESTIONS = [
  'Find men’s fashion',
  'Find women’s fashion',
  'Show new arrivals',
  'Find products under ₹1000',
  'Recommend products',
  'Help me find my size',
  'Track my order',
  'Help with my cart',
  'How can I return a product?',
  'Contact customer support',
]

export const isOrderTrackingQuestion = (question) =>
  /\b(track|tracking|order status|my order|orders)\b|অর্ডার|ট্র্যাক/i.test(question)

const normalize = (value) => String(value || '')
  .normalize('NFKC')
  .replace(/[০-৯]/g, (digit) => String('০১২৩৪৫৬৭৮৯'.indexOf(digit)))
  .toLowerCase()
  .replace(/[’']/g, '')

const isOneEditAway = (left, right) => {
  if (Math.abs(left.length - right.length) > 1 || left === right) return false
  let leftIndex = 0
  let rightIndex = 0
  let edits = 0

  while (leftIndex < left.length && rightIndex < right.length) {
    if (left[leftIndex] === right[rightIndex]) {
      leftIndex += 1
      rightIndex += 1
      continue
    }

    edits += 1
    if (edits > 1) return false
    if (left.length > right.length) leftIndex += 1
    else if (right.length > left.length) rightIndex += 1
    else {
      leftIndex += 1
      rightIndex += 1
    }
  }

  return edits + Number(leftIndex < left.length || rightIndex < right.length) <= 1
}

const queryTerms = (query) => {
  const ignoredTerms = new Set([
    'a', 'an', 'and', 'add', 'about', 'at', 'available', 'below', 'between', 'best', 'bestseller',
    'arrivals', 'best', 'bestseller', 'bestsellers', 'buy', 'can', 'cart', 'cheaper', 'clothes',
    'clothing', 'collection', 'color', 'compare', 'comparison', 'cost', 'details', 'fashion', 'find',
    'for', 'from', 'give', 'help', 'how', 'in', 'is', 'it', 'latest',
    'less', 'me', 'more', 'much', 'my', 'new', 'of', 'on', 'or', 'order', 'orders', 'please', 'popular',
    'price', 'prices', 'product', 'products', 'recommend', 'recommendation', 'recommendations', 'return',
    'rupee', 'rupees', 'rs', 'save', 'saved', 'search', 'seller', 'sellers', 'show', 'size', 'sizes', 'style', 'suggest',
    'suggestion', 'suggestions', 'the', 'to', 'under', 'up', 'versus', 'vs', 'want', 'wishlist', 'with',
    'within', 'women', 'womens', 'men', 'mens', 'pieces',
    'টাকা', 'মধ্যে', 'দাম', 'দেখাও', 'খুঁজে', 'নতুন', 'পুরুষ', 'পুরুষদের', 'মহিলা', 'মেয়েদের',
    'ছেলেদের', 'ফ্যাশন', 'পোশাক', 'কার্ট', 'অর্ডার', 'তুলনা', 'সাইজ',
  ])
  return query.match(/[a-z0-9\u0980-\u09ff]+/g)?.filter((term) =>
    term.length > 2 && !/^\d+$/.test(term) && !ignoredTerms.has(term)
  ) || []
}

const getPriceRange = (query) => {
  const between = query.match(/\b(?:between|from)\s*(?:₹|rs\.?\s*)?([\d,]+)\s*(?:and|to|-)\s*(?:₹|rs\.?\s*)?([\d,]+)/)
  if (between) {
    const first = Number(between[1].replace(/,/g, ''))
    const second = Number(between[2].replace(/,/g, ''))
    return { minimum: Math.min(first, second), maximum: Math.max(first, second) }
  }

  const maximum = query.match(/\b(?:under|below|less than|up to|upto|within|at most|budget(?: of)?|cheaper than)\s*(?:₹|rs\.?\s*)?([\d,]+)/)
    || query.match(/([\d,]+)\s*(?:টাকা|রুপি)?\s*(?:এর\s*)?মধ্যে/)
  if (maximum) return { maximum: Number(maximum[1].replace(/,/g, '')) }

  const minimum = query.match(/\b(?:over|above|more than|at least)\s*(?:₹|rs\.?\s*)?([\d,]+)/)
  if (minimum) return { minimum: Number(minimum[1].replace(/,/g, '')) }

  return null
}

const getProductWords = (product) => normalize([
  product.name,
  product.category,
  product.subCategory,
  product.color,
  product.description,
].filter(Boolean).join(' ')).match(/[a-z0-9\u0980-\u09ff]+/g) || []

const matchesTerms = (product, terms) => {
  if (!terms.length) return true
  const words = getProductWords(product)
  return terms.every((term) => words.some((word) =>
    word === term || (term.length > 3 && word.length > 3 && isOneEditAway(term, word))
  ))
}

const getPreviousProductIds = (history) => {
  const previous = [...history].reverse().find((message) =>
    message.sender === 'assistant' && Array.isArray(message.productIds) && message.productIds.length
  )
  return previous?.productIds || []
}

const priceText = (product, currency) =>
  `${currency}${Number(product.price).toLocaleString('en-IN')}`

const availableProducts = (products) => products.filter((product) =>
  product && typeof product._id === 'string' &&
  !(Number.isSafeInteger(product.stock) && product.stock === 0)
)

const getOrderReply = async ({ token, backendUrl, bengali }) => {
  if (!token) {
    return {
      text: bengali
        ? 'আপনার অর্ডার দেখতে প্রথমে সাইন ইন করুন।'
        : 'Sign in first to view the latest status of your orders.',
      action: { label: bengali ? 'অর্ডার দেখতে সাইন ইন' : 'Sign in to view orders', to: '/login', state: { from: '/orders' } },
      private: true,
    }
  }

  try {
    const response = await axios.post(
      `${backendUrl}/api/order/userorders`,
      {},
      { headers: { token } }
    )
    if (!response.data.success || !Array.isArray(response.data.orders)) {
      throw new Error('The order service returned an invalid response.')
    }

    const orders = response.data.orders.slice(0, 3).map((order) => ({
      id: String(order._id || '').slice(-8).toUpperCase(),
      status: typeof order.status === 'string' ? order.status : 'Status unavailable',
      date: Number(order.date) || null,
      amount: Number(order.amount) || 0,
      itemCount: Array.isArray(order.items) ? order.items.reduce((count, item) => count + (Number(item.quantity) || 0), 0) : 0,
    }))

    return {
      text: orders.length
        ? (bengali ? 'আপনার সাম্প্রতিক অর্ডারের বর্তমান স্ট্যাটাস:' : 'Here are the latest order statuses from your account:')
        : (bengali ? 'আপনার অ্যাকাউন্টে এখনো কোনো অর্ডার নেই।' : 'There are no orders in your account yet.'),
      orders,
      action: { label: bengali ? 'সব অর্ডার দেখুন' : 'View all orders', to: '/orders' },
      private: true,
    }
  } catch (error) {
    if (error.response?.status === 401) {
      return {
        text: bengali
          ? 'আপনার সেশন শেষ হয়েছে। অর্ডার দেখতে আবার সাইন ইন করুন।'
          : 'Your session may have expired. Sign in again to view your orders.',
        action: { label: bengali ? 'সাইন ইন' : 'Sign in', to: '/login', state: { from: '/orders' } },
        private: true,
      }
    }
    console.error('Unable to retrieve the authenticated customer orders.', error.message)
    return {
      text: bengali
        ? 'এখন অর্ডার লোড করা যাচ্ছে না। অনুগ্রহ করে অর্ডার পেজে আবার চেষ্টা করুন।'
        : 'I couldn’t load your orders just now. Please try again from your Orders page.',
      action: { label: bengali ? 'অর্ডার পেজ খুলুন' : 'Open My Orders', to: '/orders' },
      private: true,
    }
  }
}

export const getCatalogReply = async (question, context) => {
  const query = normalize(question)
  const bengali = /[\u0980-\u09ff]/.test(query)
  const say = (english, bangla) => bengali ? bangla : english
  const products = availableProducts(context.products)
  const terms = queryTerms(query)
  const range = getPriceRange(query)
  const previousIds = getPreviousProductIds(context.history)
  const category = /\b(women|womens|ladies)\b|নারী|মহিলা|মেয়েদের/.test(query)
    ? 'Women'
    : /\b(men|mens)\b|পুরুষ|ছেলেদের/.test(query)
      ? 'Men'
      : /\b(kids|children|childrens)\b|শিশু|বাচ্চাদের/.test(query)
        ? 'Kids'
        : ''
  const productMatches = (list) => list.filter((product) => matchesTerms(product, terms))
  const categoryMatches = (list) => category
    ? list.filter((product) => String(product.category || '').toLowerCase() === category.toLowerCase())
    : list
  const priceMatches = (list) => range
    ? list.filter((product) =>
      Number.isFinite(Number(product.price)) &&
      (range.minimum === undefined || Number(product.price) >= range.minimum) &&
      (range.maximum === undefined || Number(product.price) <= range.maximum)
    )
    : list
  const matchingProducts = (list = products) => productMatches(priceMatches(categoryMatches(list)))
  const productIds = (list, limit = 3) => list.slice(0, limit).map((product) => product._id)
  const catalogUnavailable = () => context.productsError
    ? say('I can’t reach the live catalog right now. Please try again later.', 'এই মুহূর্তে লাইভ পণ্য তালিকা পাওয়া যাচ্ছে না। পরে আবার চেষ্টা করুন।')
    : context.productsLoading
      ? say('The live catalog is loading. Please try again in a moment.', 'লাইভ পণ্য তালিকা লোড হচ্ছে। একটু পরে আবার চেষ্টা করুন।')
      : say('There are no matching products in the current catalog.', 'বর্তমান পণ্য তালিকায় মিলে যাওয়া কোনো পণ্য নেই।')

  if (isOrderTrackingQuestion(query)) {
    return getOrderReply({ token: context.token, backendUrl: context.backendUrl, bengali })
  }

  if (/\b(return|refund|exchange)\b|ফেরত|রিফান্ড|বদল/.test(query)) {
    return {
      text: say(
        'I can’t verify AVERON’s current return or refund terms from the available store data. Please contact Client Care for the current policy.',
        'বর্তমান রিটার্ন বা রিফান্ড নীতি যাচাই করার তথ্য আমার কাছে নেই। সঠিক নীতির জন্য Client Care-এ যোগাযোগ করুন।'
      ),
      action: { label: say('Contact Client Care', 'Client Care-এ যোগাযোগ'), to: '/contact' },
    }
  }

  if (/\b(shipping|delivery|deliver|ship)\b|ডেলিভারি|পৌঁছ/.test(query)) {
    return {
      text: say(
        'I can’t confirm delivery dates or shipping terms from the available store data. Client Care can provide current details.',
        'বর্তমান ডেলিভারির সময় বা শিপিং শর্ত যাচাই করার তথ্য আমার কাছে নেই। বিস্তারিত জানতে Client Care-এ যোগাযোগ করুন।'
      ),
      action: { label: say('Contact Client Care', 'Client Care-এ যোগাযোগ'), to: '/contact' },
    }
  }

  if (/\b(contact|support|email|phone|help desk)\b|যোগাযোগ|সহায়তা/.test(query)) {
    return {
      text: say(
        'You can reach AVERON Client Care at aranyakarak73@gmail.com or send a message through the contact page.',
        'AVERON Client Care-এ aranyakarak73@gmail.com ঠিকানায় ইমেইল করতে পারেন অথবা Contact পেজে বার্তা পাঠাতে পারেন।'
      ),
      action: { label: say('Open Contact', 'Contact পেজ খুলুন'), to: '/contact' },
    }
  }

  if (/\b(payment|pay|checkout|cash on delivery|stripe|razorpay)\b|পেমেন্ট|পেমেন্ট/.test(query)) {
    return {
      text: say(
        'At checkout, the currently configured options are Cash on Delivery, Stripe, and Razorpay. Sign in and continue to checkout to see which options are available for your order.',
        'চেকআউটে বর্তমানে Cash on Delivery, Stripe এবং Razorpay অপশন রয়েছে। আপনার অর্ডারে কোনগুলো চালু আছে দেখতে সাইন ইন করে চেকআউটে যান।'
      ),
      action: { label: say('Open your cart', 'কার্ট খুলুন'), to: '/cart' },
    }
  }

  if (/\b(discount|discounts|offer|offers|coupon|promo code)\b|ছাড়|কুপন|অফার/.test(query)) {
    return {
      text: say(
        'The product catalog doesn’t expose active discounts or coupon codes, so I can’t confirm an offer. Check the product and checkout pages for any current pricing shown there.',
        'পণ্য তালিকায় সক্রিয় ছাড় বা কুপনের তথ্য নেই, তাই কোনো অফার নিশ্চিত করতে পারছি না। বর্তমান মূল্য দেখতে পণ্য ও চেকআউট পেজ দেখুন।'
      ),
      action: { label: say('Browse products', 'পণ্য দেখুন'), to: '/collection' },
    }
  }

  if (/\b(add|put|move)\b.+\b(cart|bag)\b|\b(add to cart|put it in my cart)\b|কার্টে যোগ|কার্টে দাও/.test(query)) {
    const namedProducts = matchingProducts()
    const previousProducts = products.filter((product) => previousIds.includes(product._id))
    const suggestions = (namedProducts.length ? namedProducts : previousProducts.length ? previousProducts : products).slice(0, 3)
    return {
      text: suggestions.length
        ? say('Choose a product and one of its listed sizes below. I’ll only confirm it after the cart accepts it.', 'নিচে একটি পণ্য ও তালিকাভুক্ত সাইজ বেছে নিন। কার্টে যোগ হলেই শুধু নিশ্চিত করব।')
        : catalogUnavailable(),
      productIds: productIds(suggestions),
      allowCartAction: true,
    }
  }

  if (/\b(cart|bag)\b|কার্ট/.test(query)) {
    if (/\b(remove|delete|take out|clear)\b|সরান|বাতিল/.test(query)) {
      const cartProductIds = Object.keys(context.cartItems || {})
      const cartProducts = cartProductIds.map((id) => products.find((product) => product._id === id)).filter(Boolean)
      const suggestions = cartProducts.length ? cartProducts : products.filter((product) => previousIds.includes(product._id))
      if (suggestions.length) {
        return {
          text: say('Choose a listed piece below to remove it from your cart.', 'নিচের তালিকা থেকে একটি পণ্য বেছে নিয়ে আপনার কার্ট থেকে সরান।'),
          productIds: productIds(suggestions),
          allowCartRemoval: true,
        }
      }
    }
    const hasItems = context.cartCount > 0
    return {
      text: hasItems
        ? say(
          `Your cart has ${context.cartCount} ${context.cartCount === 1 ? 'item' : 'items'} with a merchandise total of ${context.currency}${Number(context.cartAmount).toLocaleString('en-IN')}.`,
          `আপনার কার্টে ${context.cartCount}টি পণ্য আছে। পণ্যের মোট মূল্য ${context.currency}${Number(context.cartAmount).toLocaleString('en-IN')}।`
        )
        : say('Your cart is currently empty. Open a product and choose a size to add it.', 'আপনার কার্ট এখন খালি। পণ্য যোগ করতে পেজ খুলে একটি সাইজ বেছে নিন।'),
      action: { label: say('View your cart', 'কার্ট দেখুন'), to: '/cart' },
    }
  }

  if (/\b(wishlist|wish list|save|saved pieces)\b|ইচ্ছেতালিকা|উইশলিস্ট/.test(query)) {
    const namedProducts = matchingProducts()
    if (/\b(add|save)\b.+\b(wishlist|wish list)\b|উইশলিস্টে যোগ/.test(query)) {
      const suggestions = (namedProducts.length ? namedProducts : products.filter((product) => previousIds.includes(product._id))).slice(0, 3)
      return {
        text: suggestions.length
          ? say('Use Save to Wishlist on a product below. You can remove saved pieces from the same button.', 'নিচের পণ্যের Save to Wishlist বোতাম ব্যবহার করুন। একই বোতাম দিয়ে সংরক্ষিত পণ্য সরানো যাবে।')
          : catalogUnavailable(),
        productIds: productIds(suggestions),
        allowWishlistAction: true,
      }
    }
    return {
      text: say('Use the heart icon on any product to save it. Your saved pieces are collected on the Wishlist page.', 'যেকোনো পণ্যের হার্ট আইকনে চাপ দিয়ে সেটি সংরক্ষণ করুন। সংরক্ষিত পণ্য Wishlist পেজে থাকবে।'),
      action: { label: say('Open Wishlist', 'Wishlist খুলুন'), to: '/wishlist' },
    }
  }

  if (/\b(size|sizing|fit)\b|সাইজ|মাপ/.test(query)) {
    const namedProducts = matchingProducts()
    const product = namedProducts[0] || products.find((item) => previousIds.includes(item._id))
    if (product && Array.isArray(product.sizes)) {
      return {
        text: say(
          `${product.name} lists these sizes: ${product.sizes.join(', ')}. Please confirm the size is selectable on its product page before checkout.`,
          `${product.name} পণ্যে তালিকাভুক্ত সাইজ: ${product.sizes.join(', ')}। চেকআউটের আগে পণ্য পেজে সাইজটি বেছে নেওয়া যাচ্ছে কি না নিশ্চিত করুন।`
        ),
        productIds: [product._id],
      }
    }
    return {
      text: say('Sizes vary by product. Open a product page to see its actual size options.', 'পণ্যভেদে সাইজ আলাদা। পণ্যের প্রকৃত সাইজ অপশন দেখতে পণ্য পেজ খুলুন।'),
      action: { label: say('Browse the collection', 'কালেকশন দেখুন'), to: '/collection' },
    }
  }

  const isComparison = /\b(compare|comparison|versus|vs)\b|তুলনা/.test(query)
  if (isComparison) {
    const namedProducts = products.filter((product) =>
      normalize(product.name) && query.includes(normalize(product.name))
    )
    const matchingNamedProducts = namedProducts.length ? namedProducts : matchingProducts()
    const previousProducts = products.filter((product) => previousIds.includes(product._id))
    const choices = (matchingNamedProducts.length ? matchingNamedProducts : previousProducts).slice(0, 2)
    if (choices.length >= 2) {
      const details = choices.map((product) => {
        const sizes = Array.isArray(product.sizes) ? product.sizes.join(', ') : 'not listed'
        return `${product.name}: ${priceText(product, context.currency)} · ${product.category || 'Category not listed'} · sizes ${sizes}`
      })
      return {
        text: `${say('Catalog comparison', 'পণ্য তালিকার তুলনা')}: ${details.join('; ')}.`,
        productIds: productIds(choices),
        showDetails: true,
      }
    }
    return {
      text: say('Tell me the two product names, or ask me to recommend products first and then compare them.', 'দুটি পণ্যের নাম বলুন, অথবা আগে পণ্য সাজেস্ট করতে বলুন, তারপর তুলনা করব।'),
    }
  }

  const latest = /\b(new arrivals|newest|latest|just arrived)\b|নতুন/.test(query)
  const recommendation = /\b(recommend(?:ation)?s?|suggest(?:ion)?s?|bestsellers?|best seller|popular)\b|সাজেস্ট|পরামর্শ/.test(query)
  const detailsRequest = /\b(details?|describe|description|tell me more|more about|what is|information|prices?|cost|how much)\b|বিস্তারিত|দাম/.test(query)
  const priceRequested = Boolean(range)
  const categoryRequested = Boolean(category)
  const hasListingIntent = latest || recommendation || priceRequested || categoryRequested

  if (detailsRequest) {
    const result = matchingProducts()
    const product = result[0] || products.find((item) => previousIds.includes(item._id))
    if (product) {
      const information = [
        product.category,
        product.subCategory,
        product.color ? `Color: ${product.color}` : '',
        Array.isArray(product.sizes) ? `Listed sizes: ${product.sizes.join(', ')}` : '',
        product.description,
      ].filter(Boolean).join('. ')
      return {
        text: `${product.name} · ${priceText(product, context.currency)}. ${information}`,
        productIds: [product._id],
        showDetails: true,
      }
    }
  }

  if (hasListingIntent) {
    let results = matchingProducts()
    if (recommendation && !categoryRequested && !priceRequested && !terms.length) {
      const bestsellers = results.filter((product) => product.bestseller)
      if (bestsellers.length) results = bestsellers
    }
    if (latest) results = [...results].sort((a, b) => Number(b.date || 0) - Number(a.date || 0))
    const heading = latest
      ? say('Latest pieces from the current catalog:', 'বর্তমান তালিকার নতুন পণ্যগুলো:')
      : recommendation
        ? say('Suggestions from the current catalog:', 'বর্তমান পণ্য তালিকা থেকে কিছু পরামর্শ:')
        : say('Matching pieces from the current catalog:', 'বর্তমান তালিকা থেকে মিলে যাওয়া পণ্যগুলো:')
    return {
      text: results.length ? heading : catalogUnavailable(),
      productIds: productIds(results),
      action: latest
        ? { label: say('Browse new arrivals', 'নতুন পণ্য দেখুন'), to: '/collection?sort=latest' }
        : category
          ? { label: say(`Browse ${category}`, `${category} কালেকশন দেখুন`), to: `/collection?category=${category}` }
          : { label: say('Browse the collection', 'কালেকশন দেখুন'), to: '/collection' },
    }
  }

  const searchResults = matchingProducts()
  if (searchResults.length && terms.length) {
    return {
      text: say('Matching products from the live catalog:', 'লাইভ পণ্য তালিকা থেকে মিলে যাওয়া পণ্যগুলো:'),
      productIds: productIds(searchResults),
      showDetails: true,
    }
  }

  if (/\b(hello|hi|hey)\b|নমস্কার|হ্যালো/.test(query)) {
    return {
      text: say('Hello! I can search the live catalog, check your cart, and open your account orders.', 'নমস্কার! আমি লাইভ পণ্য তালিকা খুঁজতে, কার্ট দেখতে এবং আপনার অ্যাকাউন্টের অর্ডার খুলতে পারি।'),
    }
  }

  return {
    text: context.productsError
      ? catalogUnavailable()
      : say(
        'I can search current products by name, category, or price, compare listed details, check your cart, and retrieve your signed-in order statuses. What would you like to find?',
        'আমি পণ্যের নাম, বিভাগ বা দাম দিয়ে খুঁজতে, তালিকাভুক্ত তথ্য তুলনা করতে, কার্ট দেখতে এবং সাইন-ইন করা অ্যাকাউন্টের অর্ডার স্ট্যাটাস আনতে পারি। কী খুঁজছেন?'
      ),
    action: { label: say('Browse the collection', 'কালেকশন দেখুন'), to: '/collection' },
  }
}
