export type SensorStatus = 'active' | 'inactive' | 'maintenance';

export interface SensorInput {
  name: string;
  location: string;
  district?: string;
  status?: SensorStatus;
  batteryLevel: number;
  noiseLevel: number;
  isOnline?: boolean;
}
export interface Sensor extends SensorInput {
  _id: string;
  id?: string;
  status: SensorStatus;
  isOnline: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface SensorQuery {
  search?: string;
  location?: string;
  status?: SensorStatus | '';
  isOnline?: boolean;
  minBattery?: number;
  maxBattery?: number;
  minNoise?: number;
  maxNoise?: number;
  sort?: 'name' | 'location' | 'batteryLevel' | 'noiseLevel' | 'createdAt';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}
export interface SensorPage {
  data: Sensor[];
  pagination: {
    page: number; limit: number; total: number; totalPages: number;
  };
}
export interface Summary {
  total: number; active: number; inactive: number; lowBattery: number;
  avgBattery: number | null; avgNoise: number | null;
  maxNoise: number | null;
}
export type Filters = Required<Pick<SensorQuery, 'search' | 'location' | 'status' | 'sort'>>;
