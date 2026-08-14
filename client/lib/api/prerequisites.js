import axiosClient from './axiosClient';

export async function createPrerequisite(courseId, payload) {
  const res = await axiosClient.post(`/courses/${courseId}/prerequisites`, payload);
  return res.data.data;
}

export async function deletePrerequisite(id) {
  await axiosClient.delete(`/prerequisites/${id}`);
}