import { http } from '../api/http.js';

const PorukeService = {
  getRazgovore: () => http('/api/razgovori'),
  getRazgovor: (id) => http(`/api/razgovori/${id}`),
  posalji: (id, sadrzaj) =>
    http(`/api/razgovori/${id}/poruke`, {
      method: 'POST',
      body: { sadrzaj },
    }),
  procitaj: (id) =>
    http(`/api/razgovori/${id}/procitano`, { method: 'PATCH' }),
};

export default PorukeService;
