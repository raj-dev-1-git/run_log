import mongoose from 'mongoose';
import Run from '../models/Run.js';

const allowedFields = new Set([
  'name',
  'model',
  'dataset',
  'hyperparameters',
  'accuracy',
  'loss',
  'notes',
]);

function validateBody(req, res, { allowEmpty = false } = {}) {
  if (
    !req.is('application/json') ||
    req.body === undefined ||
    req.body === null ||
    typeof req.body !== 'object' ||
    Array.isArray(req.body) ||
    (Object.keys(req.body).length === 0 &&
      Number(req.get('content-length') ?? 0) === 0 &&
      !req.get('transfer-encoding'))
  ) {
    res.status(400).json({
      error: { code: 'BAD_REQUEST', message: 'A JSON object body is required.' },
    });
    return false;
  }

  const keys = Object.keys(req.body);
  if (keys.some((key) => !allowedFields.has(key))) {
    res.status(422).json({
      error: { code: 'UNKNOWN_FIELDS', message: 'Request contains unknown fields.' },
    });
    return false;
  }

  if (!allowEmpty && keys.length === 0) {
    res.status(422).json({
      error: { code: 'EMPTY_BODY', message: 'At least one field is required.' },
    });
    return false;
  }

  return true;
}

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function badId(res) {
  res.status(400).json({
    error: { code: 'BAD_ID', message: 'The run id is invalid.' },
  });
}

function validationError(res, error) {
  res.status(422).json({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed.',
      fields: Object.keys(error.errors ?? {}),
    },
  });
}

function missingRun(res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Run not found.' },
  });
}

export async function listRuns(_req, res, next) {
  try {
    const runs = await Run.find().sort({ createdAt: -1, _id: -1 });
    res.status(200).json(runs);
  } catch (error) {
    next(error);
  }
}

export async function createRun(req, res, next) {
  if (!validateBody(req, res, { allowEmpty: true })) return;

  try {
    const run = await Run.create(req.body);
    res.status(201).json(run);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      validationError(res, error);
      return;
    }
    next(error);
  }
}

export async function getRun(req, res, next) {
  if (!validId(req.params.id)) return badId(res);

  try {
    const run = await Run.findById(req.params.id);
    if (!run) return missingRun(res);
    res.status(200).json(run);
  } catch (error) {
    next(error);
  }
}

export async function updateRun(req, res, next) {
  if (!validId(req.params.id)) return badId(res);
  if (!validateBody(req, res)) return;

  try {
    const run = await Run.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!run) return missingRun(res);
    res.status(200).json(run);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      validationError(res, error);
      return;
    }
    next(error);
  }
}

export async function deleteRun(req, res, next) {
  if (!validId(req.params.id)) return badId(res);

  try {
    const run = await Run.findByIdAndDelete(req.params.id);
    if (!run) return missingRun(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function compareRuns(req, res, next) {
  const ids = typeof req.query.ids === 'string' ? req.query.ids.split(',') : [];
  if (
    ids.length !== 2 ||
    ids[0] === ids[1] ||
    ids.some((id) => !validId(id))
  ) {
    res.status(400).json({
      error: { code: 'BAD_COMPARISON_IDS', message: 'Exactly two different valid run ids are required.' },
    });
    return;
  }

  try {
    const foundRuns = await Run.find({ _id: { $in: ids } });
    const byId = new Map(foundRuns.map((run) => [run.id, run]));
    const runs = ids.map((id) => byId.get(id));
    if (runs.some((run) => !run)) return missingRun(res);
    res.status(200).json(runs);
  } catch (error) {
    next(error);
  }
}
