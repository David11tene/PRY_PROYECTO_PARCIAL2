// Exporta la base de la API construida a partir del host actual
export const API_BASE = (typeof window !== 'undefined')
  ? `${window.location.protocol}//${window.location.hostname}:3000`
  : 'http://localhost:3000';
