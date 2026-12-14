import { http } from '../api/http.js';

const ObavijestiService = {
  get: () => http('/api/obavijesti'),
  broj: () => http('/api/obavijesti/broj'),
  procitaj: (id) =>
    http(`/api/obavijesti/${id}/procitano`, { method: 'PATCH' }),
};

export default ObavijestiService;
