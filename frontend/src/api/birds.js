import api from './auth';

export const getColumns   = ()          => api.get('/birds/columns').then(r => r.data);
export const updateColumns = (columns)  => api.put('/birds/columns', columns).then(r => r.data);
export const getBirds     = ()          => api.get('/birds').then(r => r.data);
export const createBird   = (data)      => api.post('/birds', data).then(r => r.data);
export const updateBird   = (id, data)  => api.put(`/birds/${id}`, data).then(r => r.data);
export const deleteBird   = (id)        => api.delete(`/birds/${id}`);
