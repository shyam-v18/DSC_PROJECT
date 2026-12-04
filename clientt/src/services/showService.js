// clientt/src/services/showService.js
import api from './api.js';

export const showService = {
  async listMine() {
    const { data } = await api.get('/shows/mine');
    return data; // { shows }
  },
  async list() {
    const { data } = await api.get('/shows');
    return data; // { shows }
  },
  async getById(id) {
    const { data } = await api.get(`/shows/${id}`);
    return data; // { show }
  },
  async create(payload) {
    const { data } = await api.post('/shows', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/shows/${id}`, payload);
    return data;
  },
  async publish(id) {
    const { data } = await api.patch(`/shows/${id}/publish`);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/shows/${id}`);
    return data;
  },
};