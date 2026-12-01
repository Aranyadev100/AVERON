import { toast as reactToast } from 'react-toastify'

export const toast = {
  success: (message, options) => reactToast.success(message, { autoClose: 4000, ...options }),
  error: (message, options) => reactToast.error(message, { autoClose: 6000, ...options }),
}
