import { http } from '../api/http.js';

const KategorijeServicesApi = {
  get: () => http('/api/kategorije'),
  getByID: (id) => http(`/api/kategorije/${id}`),
  dodaj: (kategorija) =>
    http('/api/kategorije', { method: 'POST', body: kategorija }),
  promijeni: (id, kategorija) =>
    http(`/api/kategorije/${id}`, { method: 'PUT', body: kategorija }),
  obrisi: (id) => http(`/api/kategorije/${id}`, { method: 'DELETE' }),
};

export default KategorijeServicesApi;
