import axios from 'axios'

/**
 * One shared axios client for the whole app.
 * - baseURL: change the server address in ONE place
 * - request interceptor: adds the Bearer token automatically
 * - response interceptor: if the token is expired/invalid (401), log the user out
 */
const api = axios.create({
  baseURL: 'https://route-posts.routemisr.com',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('userToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthRequest =
      err.config?.url?.includes('/users/signin') ||
      err.config?.url?.includes('/users/signup')

    if (
      err.response?.status === 401 &&
      localStorage.getItem('userToken') &&
      !isAuthRequest
    ) {
      localStorage.removeItem('userToken')
      window.location.href = '/login'
    }

    return Promise.reject(err)
  }
)

export default api
