import axiosClient from './axiosClient';

export async function fetchCurricula() {
  const res = await axiosClient.get('/curricula');
  return res.data.data;
}

export async function createCurriculum(payload) {
  const res = await axiosClient.post('/curricula', payload);
  return res.data.data;
}

export async function fetchCurriculumById(id) {
  const res = await axiosClient.get(`/curricula/${id}`);
  return res.data.data;
}