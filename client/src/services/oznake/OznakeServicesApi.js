import { http } from '../api/http.js';

const OznakeServicesApi = {
  get: () => http('/api/oznake'),
  getByID: (id) => http(`/api/oznake/${id}`),
  dodaj: (oznaka) => http('/api/oznake', { method: 'POST', body: oznaka }),
  promijeni: (id, oznaka) =>
    http(`/api/oznake/${id}`, { method: 'PUT', body: oznaka }),
  obrisi: (id) => http(`/api/oznake/${id}`, { method: 'DELETE' }),
};

export default OznakeServicesApi;
