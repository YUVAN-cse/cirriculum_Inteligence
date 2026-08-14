import axiosClient from './axiosClient';

export async function fetchSkills() {
  const res = await axiosClient.get('/skills');
  return res.data.data;
}