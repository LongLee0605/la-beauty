import { request } from '../../shared/api.js'

export const adminRequest = (path, options) => request('/admin' + path, options)
