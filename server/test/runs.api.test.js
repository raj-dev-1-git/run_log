import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../src/app.js';
import Run from '../src/models/Run.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 120_000);

beforeEach(async () => {
  await Run.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

const validRun = {
  name: 'baseline',
  model: 'resnet',
  dataset: 'imagenet',
};

describe('Run API', () => {
  it('creates and lists runs', async () => {
    const created = await request(app).post('/api/runs').send(validRun);
    expect(created.status).toBe(201);
    expect(created.body.name).toBe('baseline');

    const listed = await request(app).get('/api/runs');
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);
  });

  it('rejects unknown body fields with 422', async () => {
    const response = await request(app)
      .post('/api/runs')
      .send({ ...validRun, unexpected: true });

    expect(response.status).toBe(422);
  });

  it.each([
    ['missing', (agent) => agent.post('/api/runs').set('Content-Type', 'application/json')],
    ['array', (agent) => agent.post('/api/runs').set('Content-Type', 'application/json').send('[]')],
    ['non-JSON', (agent) => agent.post('/api/runs').set('Content-Type', 'text/plain').send('not json')],
    ['malformed JSON', (agent) => agent.post('/api/runs').set('Content-Type', 'application/json').send('{"name":')],
  ])('returns 400 for %s request bodies', async (_label, sendRequest) => {
    const response = await sendRequest(request(app));
    expect(response.status).toBe(400);
  });

  it('returns 422 for an empty PATCH and invalid accuracy, and returns the updated run', async () => {
    const created = await request(app).post('/api/runs').send(validRun);
    const id = created.body._id;

    const emptyPatch = await request(app).patch(`/api/runs/${id}`).send({});
    expect(emptyPatch.status).toBe(422);

    const tooHigh = await request(app).patch(`/api/runs/${id}`).send({ accuracy: 5 });
    expect(tooHigh.status).toBe(422);

    const uncastable = await request(app).patch(`/api/runs/${id}`).send({ accuracy: 'high' });
    expect(uncastable.status).toBe(422);

    const updated = await request(app).patch(`/api/runs/${id}`).send({ notes: 'updated' });
    expect(updated.status).toBe(200);
    expect(updated.body.notes).toBe('updated');
  });

  it('returns 400 for malformed ids and 404 for missing runs', async () => {
    const malformed = await request(app).get('/api/runs/not-an-id');
    expect(malformed.status).toBe(400);

    const missing = await request(app).get(`/api/runs/${new mongoose.Types.ObjectId()}`);
    expect(missing.status).toBe(404);
  });

  it('compares exactly two distinct runs in the requested order', async () => {
    const first = await Run.create({ ...validRun, name: 'first' });
    const second = await Run.create({ ...validRun, name: 'second' });

    const compared = await request(app).get(`/api/runs/compare?ids=${second.id},${first.id}`);
    expect(compared.status).toBe(200);
    expect(compared.body.map((run) => run._id)).toEqual([second.id, first.id]);

    for (const ids of [`${first.id}`, `${first.id},${first.id}`, `${first.id},${second.id},${first.id}`, 'bad,bad']) {
      const invalid = await request(app).get(`/api/runs/compare?ids=${ids}`);
      expect(invalid.status).toBe(400);
    }
  });

  it('reads and deletes a run, and returns 404 for absent resources', async () => {
    const created = await request(app).post('/api/runs').send(validRun);
    const id = created.body._id;

    expect((await request(app).get(`/api/runs/${id}`)).status).toBe(200);
    expect((await request(app).delete(`/api/runs/${id}`)).status).toBe(204);
    expect((await request(app).get(`/api/runs/${id}`)).status).toBe(404);
  });
});
