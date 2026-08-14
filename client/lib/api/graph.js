import axiosClient from './axiosClient';

export async function fetchGraph(curriculumId) {
  const res = await axiosClient.get(`/curricula/${curriculumId}/graph`);
  return res.data.data;
}