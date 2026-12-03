// clientt/src/services/authService.js
import api from './api.js';

export const authService = {
  async register(email, password) {
    const { data } = await api.post('/auth/register', { email, password });
    return data;
  },
  async login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },
  async me() {
    const { data } = await api.get('/auth/me');
    return data;
  },
  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },
};