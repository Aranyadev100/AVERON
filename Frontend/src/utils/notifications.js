import { toast as reactToast } from 'react-toastify'

const emit = (type, message, options = {}) => {
  const text = typeof message === 'string' ? message.trim() : ''
  if (!text) return

  const toastId = options.toastId || `${type}:${text}`
  const config = {
    toastId,
    closeButton: true,
    closeOnClick: true,
    pauseOnHover: true,
    pauseOnFocusLoss: true,
    draggable: false,
    ...options,
  }

  if (reactToast.isActive(toastId)) {
    reactToast.update(toastId, { render: text, type, ...config })
    return toastId
  }

  return reactToast[type](text, config)
}

export const toast = {
  success: (message, options) => emit('success', message, { autoClose: 4500, ...options }),
  error: (message, options) => emit('error', message, { autoClose: 6500, ...options }),
  warning: (message, options) => emit('warning', message, { autoClose: false, ...options }),
  info: (message, options) => emit('info', message, { autoClose: 5000, ...options }),
}
