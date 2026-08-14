import axiosClient from './axiosClient';

export async function fetchSemesters(curriculumId) {
  const res = await axiosClient.get(`/curricula/${curriculumId}/semesters`);
  return res.data.data;
}

export async function createSemester(curriculumId, payload) {
  const res = await axiosClient.post(`/curricula/${curriculumId}/semesters`, payload);
  return res.data.data;
}

export async function updateSemester(id, payload) {
  const res = await axiosClient.patch(`/semesters/${id}`, payload);
  return res.data.data;
}

export async function deleteSemester(id) {
  await axiosClient.delete(`/semesters/${id}`);
}

export async function reorderSemesters(curriculumId, orderedIds) {
  const res = await axiosClient.patch(`/curricula/${curriculumId}/semesters/reorder`, { orderedIds });
  return res.data.data;
}