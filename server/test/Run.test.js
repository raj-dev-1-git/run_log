import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Run from '../src/models/Run.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Run model', () => {
  it('requires name, model, and dataset', async () => {
    const run = new Run();
    const error = await run.validate().catch((validationError) => validationError);

    expect(error.errors.name).toBeDefined();
    expect(error.errors.model).toBeDefined();
    expect(error.errors.dataset).toBeDefined();
  });

  it('enforces field length limits', async () => {
    const run = new Run({
      name: 'n'.repeat(121),
      model: 'm'.repeat(121),
      dataset: 'd'.repeat(121),
      notes: 'x'.repeat(5001),
    });

    const error = await run.validate().catch((validationError) => validationError);

    expect(error.errors.name).toBeDefined();
    expect(error.errors.model).toBeDefined();
    expect(error.errors.dataset).toBeDefined();
    expect(error.errors.notes).toBeDefined();
  });

  it.each([
    ['accuracy below zero', { accuracy: -0.01 }],
    ['accuracy above one', { accuracy: 1.01 }],
    ['negative loss', { loss: -0.01 }],
  ])('rejects %s', async (_label, values) => {
    const run = new Run({ name: 'test', model: 'model', dataset: 'data', ...values });
    const error = await run.validate().catch((validationError) => validationError);

    expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
  });

  it('accepts accuracy boundaries and zero loss', async () => {
    const run = new Run({
      name: 'test',
      model: 'model',
      dataset: 'data',
      accuracy: 0,
      loss: 0,
    });

    await expect(run.validate()).resolves.toBeUndefined();
    run.accuracy = 1;
    await expect(run.validate()).resolves.toBeUndefined();
  });

  it('persists empty hyperparameters', async () => {
    const run = await Run.create({
      name: 'test',
      model: 'model',
      dataset: 'data',
      hyperparameters: {},
    });
    const savedRun = await Run.findById(run.id).lean();

    expect(savedRun.hyperparameters).toEqual({});
    expect(Object.hasOwn(savedRun, 'hyperparameters')).toBe(true);
  });

  it.each([['array', []], ['string', 'invalid'], ['number', 42]])(
    'rejects hyperparameters supplied as a %s',
    async (_label, hyperparameters) => {
      const run = new Run({
        name: 'test',
        model: 'model',
        dataset: 'data',
        hyperparameters,
      });

      const error = await run.validate().catch((validationError) => validationError);

      expect(error.errors.hyperparameters).toBeDefined();
    },
  );
});
