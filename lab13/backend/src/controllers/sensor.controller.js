import mongoose from 'mongoose';
import Sensor from '../models/sensor.model.js';
import { bad, parseQuery } from './query.js';

const types = { name: 'string', location: 'string', district: 'string',
  status: 'string', batteryLevel: 'number', noiseLevel: 'number',
  isOnline: 'boolean' };
function bodyOf(req, partial = false) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      !Object.keys(body).length) throw bad('Invalid body');
  for (const [key, value] of Object.entries(body)) {
    if (!Object.hasOwn(types, key) || typeof value !== types[key] ||
        (typeof value === 'number' && !Number.isFinite(value)))
      throw bad('Invalid field: ' + key);
  }
  if (!partial) for (const key of ['name','location',
    'batteryLevel','noiseLevel']) {
    if (!Object.hasOwn(body, key)) throw bad('Required: ' + key);
  }
  return body;
}
function idOf(req) {
  if (!mongoose.isObjectIdOrHexString(req.params.id))
    throw bad('Invalid ObjectId');
  return req.params.id;
}
function found(doc, res) {
  return doc ? res.json(doc) : res.status(404).json({ error: 'Not found' });
}

async function list(req, res) {
  const { filter, sort, page, limit, skip } = parseQuery(req.query);
  // Keep the old array format when pagination was not requested.
  if (req.query.page === undefined && req.query.limit === undefined) {
    return res.json(await Sensor.find(filter).sort(sort).limit(100));
  }
  const [data, total] = await Promise.all([
    Sensor.find(filter).sort(sort).skip(skip).limit(limit),
    Sensor.countDocuments(filter)
  ]);
  res.json({ data, pagination: { page, limit, total,
    totalPages: Math.ceil(total / limit) } });
}

async function get(req, res) {
  return found(await Sensor.findById(idOf(req)), res);
}

async function create(req, res) {
  const doc = await Sensor.create(bodyOf(req));
  res.status(201).json(doc);
}

async function update(req, res) {
  const id = idOf(req);
  const partial = req.method === 'PATCH';
  const body = bodyOf(req, partial);
  const options = { returnDocument: 'after', runValidators: true };
  if (partial) {
    return found(await Sensor.findByIdAndUpdate(id, { $set: body }, options), res);
  }
  // PUT зберігає ідентифікатор і дату створення, повністю замінює решту полів.
  const old = await Sensor.findById(id).select('createdAt');
  if (!old) return found(null, res);
  const replacement = { status: 'active', isOnline: true, ...body, createdAt: old.createdAt };
  return found(await Sensor.findOneAndReplace({ _id: id }, replacement, options), res);
}

async function remove(req, res) {
  const doc = await Sensor.findByIdAndDelete(idOf(req));
  if (!doc) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
}
export { list, get, create, update, remove };
