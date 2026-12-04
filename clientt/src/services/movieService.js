// clientt/src/services/movieService.js
import api from './api.js';

export const movieService = {
  async getActive() {
    const { data } = await api.get('/movies/active');
    return data; // { movie | null }
  },
  async list() {
    const { data } = await api.get('/movies');
    return data; // { movies }
  },
  async create(payload) {
    const { data } = await api.post('/movies', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/movies/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/movies/${id}`);
    return data;
  },
};