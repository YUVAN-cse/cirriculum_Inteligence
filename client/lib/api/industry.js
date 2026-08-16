import axiosClient from './axiosClient';

export async function fetchIndustryRoles() {
  const res = await axiosClient.get('/industry/roles');
  return res.data.data;
}

export async function fetchIndustryAlignment(curriculumId, roleSlug) {
  const res = await axiosClient.get(`/curricula/${curriculumId}/industry-alignment`, {
    params: { role: roleSlug }
  });
  return res.data.data;
}