const asyncHandler = require('../../shared/middleware/asyncHandler');
const simulationService = require('./simulation.service');

const createSimulation = asyncHandler(async (req, res) => {
  const { operations } = req.body;
  const { role } = req.query;
  const result = await simulationService.createSimulation(req.params.id, operations, role || null);
  res.status(201).json({ success: true, data: result });
});

const applySimulation = asyncHandler(async (req, res) => {
  const result = await simulationService.applySimulation(req.params.id);
  res.json({ success: true, data: result });
});

const discardSimulation = asyncHandler(async (req, res) => {
  const result = await simulationService.discardSimulation(req.params.id);
  res.json({ success: true, data: result });
});

module.exports = { createSimulation, applySimulation, discardSimulation };