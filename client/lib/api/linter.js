import axiosClient from './axiosClient';

export async function fetchLinterReport(curriculumId) {
  const res = await axiosClient.get(`/curricula/${curriculumId}/linter`);
  return res.data.data;
}