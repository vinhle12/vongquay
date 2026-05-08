import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const ADMIN_SECRET = process.env.REACT_APP_ADMIN_SECRET || '';

export const publicApi = axios.create({ baseURL: `${BASE}/api/wheel` });

export const adminApi = axios.create({
  baseURL: `${BASE}/api/admin`,
  headers: { 'x-admin-secret': ADMIN_SECRET }
});

export const SOCKET_URL = BASE;
