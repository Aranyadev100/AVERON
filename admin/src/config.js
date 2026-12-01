export const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'
export const storeUrl = (import.meta.env.VITE_STORE_URL || 'http://localhost:5173').replace(/\/$/, '')
export const currency = '₹'
