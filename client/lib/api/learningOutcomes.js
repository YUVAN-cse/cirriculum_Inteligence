import axiosClient from './axiosClient';

export async function createLearningOutcome(courseId, payload) {
  const res = await axiosClient.post(`/courses/${courseId}/learning-outcomes`, payload);
  return res.data.data;
}

export async function updateLearningOutcome(id, payload) {
  const res = await axiosClient.patch(`/learning-outcomes/${id}`, payload);
  return res.data.data;
}

export async function deleteLearningOutcome(id) {
  await axiosClient.delete(`/learning-outcomes/${id}`);
}