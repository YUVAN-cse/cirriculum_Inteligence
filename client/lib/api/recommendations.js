import axiosClient from './axiosClient';

export async function fetchRecommendations(curriculumId, roleSlug) {
  const res = await axiosClient.get(`/curricula/${curriculumId}/recommendations`, {
    params: roleSlug ? { role: roleSlug } : {}
  });
  return res.data.data;
}