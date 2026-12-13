import { http } from '../api/http.js';

const StatistikeService = {
  javno: () => http('/api/statistike/javno'),
  get: () => http('/api/statistike'),
};

export default StatistikeService;
