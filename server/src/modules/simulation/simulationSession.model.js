const mongoose = require('mongoose');

const SIMULATION_STATUS = ['PREVIEWED', 'APPLIED', 'DISCARDED'];

const operationSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true }
  },
  { _id: false }
);

const simulationSessionSchema = new mongoose.Schema(
  {
    curriculumId: { type: mongoose.Schema.Types.ObjectId, ref: 'Curriculum', required: true, index: true },
    roleSlug: { type: String, default: null },
    operations: { type: [operationSchema], required: true },
    status: { type: String, enum: SIMULATION_STATUS, default: 'PREVIEWED' },
    // Fingerprint of the curriculum's content at preview time — used to
    // detect staleness before Apply. See simulation.snapshot.js.
    curriculumFingerprint: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('SimulationSession', simulationSessionSchema);