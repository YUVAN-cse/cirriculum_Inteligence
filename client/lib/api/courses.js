import axiosClient from './axiosClient';

export async function createCourse(semesterId, payload) {
  const res = await axiosClient.post(`/semesters/${semesterId}/courses`, payload);
  return res.data.data;
}

export async function fetchCourse(id) {
  const res = await axiosClient.get(`/courses/${id}`);
  return res.data.data;
}

export async function updateCourse(id, payload) {
  const res = await axiosClient.patch(`/courses/${id}`, payload);
  return res.data.data;
}

export async function deleteCourse(id) {
  await axiosClient.delete(`/courses/${id}`);
}

export async function attachSkill(courseId, payload) {
  const res = await axiosClient.post(`/courses/${courseId}/skills`, payload);
  return res.data.data;
}

export async function detachSkill(courseId, skillId) {
  const res = await axiosClient.delete(`/courses/${courseId}/skills/${skillId}`);
  return res.data.data;
}