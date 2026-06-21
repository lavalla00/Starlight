import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

// Auth
export const exchangeSession = (session_id) =>
  api.post("/auth/session", { session_id }).then((r) => r.data);
export const fetchMe = () => api.get("/auth/me").then((r) => r.data);
export const logout = () => api.post("/auth/logout").then((r) => r.data);
export const updateMe = (payload) => api.patch("/users/me", payload).then((r) => r.data);

// Celebrities
export const listCelebrities = (params = {}) =>
  api.get("/celebrities", { params }).then((r) => r.data);
export const getCelebrity = (id) => api.get(`/celebrities/${id}`).then((r) => r.data);
export const createCelebrity = (payload) =>
  api.post("/celebrities", payload).then((r) => r.data);
export const updateCelebrity = (id, payload) =>
  api.patch(`/celebrities/${id}`, payload).then((r) => r.data);
export const deleteCelebrity = (id) =>
  api.delete(`/celebrities/${id}`).then((r) => r.data);

// Follows
export const followCelebrity = (id) =>
  api.post(`/celebrities/${id}/follow`).then((r) => r.data);
export const unfollowCelebrity = (id) =>
  api.delete(`/celebrities/${id}/follow`).then((r) => r.data);
export const myFollows = () => api.get("/me/follows").then((r) => r.data);

// Concerts
export const addConcert = (celebId, payload) =>
  api.post(`/celebrities/${celebId}/concerts`, payload).then((r) => r.data);
export const deleteConcert = (celebId, conId) =>
  api.delete(`/celebrities/${celebId}/concerts/${conId}`).then((r) => r.data);
export const allConcerts = () => api.get("/concerts").then((r) => r.data);

// Updates
export const listUpdates = () => api.get("/updates").then((r) => r.data);
export const createUpdate = (payload) => api.post("/updates", payload).then((r) => r.data);
export const deleteUpdate = (id) => api.delete(`/updates/${id}`).then((r) => r.data);

// Concert PATCH
export const updateConcert = (celebId, conId, payload) =>
  api.patch(`/celebrities/${celebId}/concerts/${conId}`, payload).then((r) => r.data);

// Meta
export const listGenres = () => api.get("/genres").then((r) => r.data);

// Nearby + Compare
export const nearbyForMe = () => api.get("/me/nearby").then((r) => r.data);
export const compareCelebrities = (ids) =>
  api.get("/compare", { params: { ids: ids.join(",") } }).then((r) => r.data);

// Upload
export const uploadFile = async (file) => {
  const form = new FormData();
  form.append("file", file);
  const r = await api.post("/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
  return r.data;
};

// Build a URL that serves a stored file
export const fileUrl = (path) => (path ? `${API_BASE}/files/${path}` : null);
