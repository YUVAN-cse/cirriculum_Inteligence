import axiosClient from './axiosClient';

export async function createSimulation(curriculumId, operations, roleSlug) {
  const res = await axiosClient.post(
    `/curricula/${curriculumId}/simulations`,
    { operations },
    { params: roleSlug ? { role: roleSlug } : {} }
  );
  return res.data.data;
}

export async function applySimulation(simulationId) {
  const res = await axiosClient.post(`/simulations/${simulationId}/apply`);
  return res.data.data;
}

export async function discardSimulation(simulationId) {
  const res = await axiosClient.post(`/simulations/${simulationId}/discard`);
  return res.data.data;
}