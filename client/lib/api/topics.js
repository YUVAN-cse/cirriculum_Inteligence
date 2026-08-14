import axiosClient from './axiosClient';

export async function createTopic(moduleId, payload) {
  const res = await axiosClient.post(`/modules/${moduleId}/topics`, payload);
  return res.data.data;
}

export async function updateTopic(id, payload) {
  const res = await axiosClient.patch(`/topics/${id}`, payload);
  return res.data.data;
}

export async function deleteTopic(id) {
  await axiosClient.delete(`/topics/${id}`);
}