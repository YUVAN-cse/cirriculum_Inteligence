import axiosClient from './axiosClient';

export async function createAssessment(courseId, payload) {
  const res = await axiosClient.post(`/courses/${courseId}/assessments`, payload);
  return res.data.data;
}

export async function updateAssessment(id, payload) {
  const res = await axiosClient.patch(`/assessments/${id}`, payload);
  return res.data.data;
}

export async function deleteAssessment(id) {
  await axiosClient.delete(`/assessments/${id}`);
}