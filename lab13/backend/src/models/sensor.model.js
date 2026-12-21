import mongoose from 'mongoose';
const sensorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true,
    maxlength: 100 },
  location: { type: String, required: true, trim: true,
    maxlength: 100 },
  district: { type: String, trim: true, maxlength: 100 },
  status: { type: String, enum: ['active', 'inactive',
    'maintenance'], default: 'active', required: true },
  batteryLevel: { type: Number, required: true,
    min: 0, max: 100 },
  noiseLevel: { type: Number, required: true,
    min: 0, max: 140 },
  isOnline: { type: Boolean, default: true, required: true }
}, { timestamps: true, collection: 'sensors',
  versionKey: false, toJSON: { virtuals: true } });
sensorSchema.index({ location: 1 });
sensorSchema.index({ status: 1 });
sensorSchema.index({ batteryLevel: 1 });
export default mongoose.model('Sensor', sensorSchema);
