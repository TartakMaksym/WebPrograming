// MongoDB Playground
use('acoustic_guard_lab13');
db.sensors.aggregate([
  { $match: { location: 'Львів' } },
  { $group: { _id: '$status', total: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]);
db.sensors.aggregate([
  { $match: { location: 'Львів' } },
  { $group: { _id: '$status', total: { $sum: 1 } } },
  { $project: { _id: 0, status: '$_id', total: 1 } },
  { $sort: { status: 1 } }
]);
// MongoDB Playground після запуску моделі
use('acoustic_guard_lab13');
db.sensors.getIndexes();
db.sensors.find({ location: 'Львів' }).explain('executionStats');
db.sensors.find({ location: 'Львів' })
  .hint({ location: 1 }).explain('executionStats');
