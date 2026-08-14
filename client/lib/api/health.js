import axiosClient from './axiosClient';

export async function fetchHealthReport(curriculumId) {
  const res = await axiosClient.get(`/curricula/${curriculumId}/health`);
  return res.data.data;
}