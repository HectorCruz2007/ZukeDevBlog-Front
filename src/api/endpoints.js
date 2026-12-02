// Una función por endpoint de la API.
import { request } from './client';

// ---------- Autenticación ----------
export const login = (email, password) =>
  request('/auth/login', { method: 'POST', body: { email, password }, auth: false });

export const changePassword = (currentPassword, newPassword) =>
  request('/auth/password', { method: 'PUT', body: { currentPassword, newPassword } });

// ---------- CMS ----------
export const getBlockTypes = () => request('/blocks');

export function uploadImage(file) {
  const form = new FormData();
  form.append('file', file);
  return request('/images', { method: 'POST', form });
}

export function listPosts({ page = 1, limit = 10, status } = {}) {
  const params = new URLSearchParams({ page, limit });
  if (status) params.set('status', status);
  return request(`/posts?${params}`);
}

export const getPost = (id) => request(`/posts/${id}`);
export const createPost = (post) => request('/posts', { method: 'POST', body: post });
export const updatePost = (id, post) => request(`/posts/${id}`, { method: 'PUT', body: post });
export const deletePost = (id) => request(`/posts/${id}`, { method: 'DELETE' });

// ---------- Plantillas ----------
export const listTemplates = () => request('/templates');
export const getTemplate = (id) => request(`/templates/${id}`);
export const createTemplate = (template) => request('/templates', { method: 'POST', body: template });
export const updateTemplate = (id, template) => request(`/templates/${id}`, { method: 'PUT', body: template });
export const deleteTemplate = (id) => request(`/templates/${id}`, { method: 'DELETE' });

// ---------- Landing ----------
export const getLanding = () => request('/landing');
export const saveLanding = (landing) => request('/landing', { method: 'PUT', body: landing });
export const listTechnologies = () => request('/landing/technologies');

// ---------- Generador de sitios (1 = blog, 2 = landing) ----------
export const BLOG_SITE = 1;
export const LANDING_SITE = 2;
export const startBuild = (siteId = BLOG_SITE) => request('/builds', { method: 'POST', body: { siteId } });
export const listBuilds = (siteId) => request(siteId ? `/builds?siteId=${siteId}` : '/builds');
export const getBuild = (id) => request(`/builds/${id}`);
export const getSite = (siteId = BLOG_SITE) => request(`/sites/${siteId}`); // destino en GitHub Pages

// ---------- Métricas ----------
// tzOffset: minutos de diferencia con UTC, para que los días coincidan con la hora local
export const getMetrics = (days = 14) =>
  request(`/metrics?days=${days}&tzOffset=${-new Date().getTimezoneOffset()}`);

// ---------- Blog público (sin token) ----------
export const listPublicPosts = (page = 1, limit = 20) =>
  request(`/public/posts?page=${page}&limit=${limit}`, { auth: false });
export const getPublicPost = (slug) => request(`/public/posts/${encodeURIComponent(slug)}`, { auth: false });
export const registerView = (slug) =>
  request(`/public/posts/${encodeURIComponent(slug)}/views`, { method: 'POST', auth: false });
