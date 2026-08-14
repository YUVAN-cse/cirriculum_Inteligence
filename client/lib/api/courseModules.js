import axiosClient from './axiosClient';

export async function createModule(courseId, payload) {
  const res = await axiosClient.post(`/courses/${courseId}/modules`, payload);
  return res.data.data;
}

export async function updateModule(id, payload) {
  const res = await axiosClient.patch(`/modules/${id}`, payload);
  return res.data.data;
}

export async function deleteModule(id) {
  await axiosClient.delete(`/modules/${id}`);
}