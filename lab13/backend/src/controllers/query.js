function bad(message) {
  return Object.assign(new Error(message), { status: 400 });
}
function number(value, key, min, max, integer = false) {
  if (typeof value !== 'string' || !value.trim()) throw bad(key);
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max ||
      (integer && !Number.isInteger(n))) throw bad(key);
  return n;
}
function parseQuery(q) {
  const allowed = ['district', 'status', 'location', 'minBattery', 'maxBattery',
    'minNoise', 'maxNoise', 'search', 'isOnline', 'sort', 'order',
    'page', 'limit'];
  for (const [key, value] of Object.entries(q)) {
    if (!allowed.includes(key) || typeof value !== 'string' ||
        !value.trim() || value.length > 100) throw bad(key);
  }
  const filter = {};
  if (q.status !== undefined) {
    if (!['active','inactive','maintenance'].includes(q.status))
      throw bad('status');
    filter.status = q.status;
  }
  if (q.district !== undefined) filter.district = q.district.trim();
  if (q.location !== undefined) filter.location = q.location.trim();
  for (const [field, lo, hi, max] of [
    ['batteryLevel', 'minBattery', 'maxBattery', 100],
    ['noiseLevel', 'minNoise', 'maxNoise', 140]
  ]) {
    const range = {};
    if (q[lo] !== undefined) range.$gte = number(q[lo], lo, 0, max);
    if (q[hi] !== undefined) range.$lte = number(q[hi], hi, 0, max);
    if (range.$gte > range.$lte) throw bad(lo + ' > ' + hi);
    if (Object.keys(range).length) filter[field] = range;
  }
  if (q.isOnline !== undefined) {
    if (!['true', 'false'].includes(q.isOnline)) throw bad('isOnline');
    filter.isOnline = q.isOnline === 'true';
  }
  if (q.search !== undefined) {
    const escaped = q.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = { $regex: escaped, $options: 'i' };
    filter.$or = [{ name: pattern }, { location: pattern }];
  }
  const field = q.sort || 'createdAt';
  if (!['name','location','batteryLevel','noiseLevel','createdAt']
      .includes(field)) throw bad('sort');
  if (q.order && !['asc','desc'].includes(q.order)) throw bad('order');
  const sort = { [field]: q.order === 'asc' ? 1 : -1, _id: 1 };
  const page = number(q.page ?? '1', 'page', 1, 10000, true);
  const limit = number(q.limit ?? '10', 'limit', 1, 100, true);
  return { filter, sort, page, limit, skip: (page - 1) * limit };
}
export { bad, number, parseQuery };
