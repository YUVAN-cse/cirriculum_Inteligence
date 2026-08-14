const asyncHandler = require('../../shared/middleware/asyncHandler');
const graphService = require('./graph.service');

const getGraph = asyncHandler(async (req, res) => {
  const graph = await graphService.buildGraph(req.params.id);
  res.json({ success: true, data: graph });
});

module.exports = { getGraph };