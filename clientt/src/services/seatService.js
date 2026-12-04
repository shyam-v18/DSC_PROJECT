// clientt/src/services/seatService.js
import api from './api.js';

export const seatService = {
  async list(showId) {
    const { data } = await api.get(`/shows/${showId}/seats`);
    return data; // { seatConfiguration, seats, stats }
  },
  async block(showId, seatId) {
    const { data } = await api.patch(
      `/shows/${showId}/seats/${seatId}/block`
    );
    return data;
  },
  async unblock(showId, seatId) {
    const { data } = await api.patch(
      `/shows/${showId}/seats/${seatId}/unblock`
    );
    return data;
  },
  async reserve(showId, seatId) {
    const { data } = await api.patch(
      `/shows/${showId}/seats/${seatId}/reserve`
    );
    return data;
  },
};