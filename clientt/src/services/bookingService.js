// clientt/src/services/bookingService.js
import api from './api.js';

export const bookingService = {
  async create(showId, seatId) {
    const { data } = await api.post('/bookings', { showId, seatId });
    return data; // { booking }
  },
  async my() {
    const { data } = await api.get('/bookings/my');
    return data; // { bookings }
  },
  async getById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },
  async cancel(id) {
    const { data } = await api.delete(`/bookings/${id}`);
    return data;
  },
};