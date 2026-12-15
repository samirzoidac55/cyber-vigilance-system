import {
  startSimulation,
  pauseSimulation,
  stopSimulation,
  generateSingleEvent,
  getSimulatorStatus,
  setSimulatorFrequency,
} from '../services/eventSimulator.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getStatus = asyncHandler(async (req, res) => {
  res.json({ success: true, data: getSimulatorStatus() });
});

export const start = asyncHandler(async (req, res) => {
  const { frequency = 15000 } = req.body;
  const io = req.app.get('io');
  startSimulation(io, Number(frequency));
  res.json({ success: true, data: { message: 'Simulateur démarré', ...getSimulatorStatus() } });
});

export const pause = asyncHandler(async (req, res) => {
  pauseSimulation();
  res.json({ success: true, data: { message: 'Simulateur en pause', ...getSimulatorStatus() } });
});

export const stop = asyncHandler(async (req, res) => {
  stopSimulation();
  res.json({ success: true, data: { message: 'Simulateur arrêté', ...getSimulatorStatus() } });
});

export const generateOne = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const alert = await generateSingleEvent(io);
  res.status(201).json({ success: true, data: alert });
});

export const setFrequency = asyncHandler(async (req, res) => {
  const { frequency } = req.body;
  setSimulatorFrequency(Number(frequency));
  res.json({ success: true, data: { frequency: Number(frequency) } });
});
