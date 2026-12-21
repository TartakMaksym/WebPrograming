import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { Sensor } from './sensor';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  sensors: Sensor[] = [
    { id: 1, name: 'Сенсор Центр', district: 'Галицький', noiseLevel: 72, status: 'active' },
    { id: 2, name: 'Сенсор Сихів', district: 'Сихівський', noiseLevel: 58, status: 'active' },
    { id: 3, name: 'Сенсор Левандівка', district: 'Залізничний', noiseLevel: 45, status: 'inactive' }
  ];

  newName = '';
  newDistrict = '';
  newNoiseLevel: number | null = null;
  message = '';
  private nextId = 4;

  get activeCount(): number {
    return this.sensors.filter(sensor => sensor.status === 'active').length;
  }

  addSensor(): void {
    const name = this.newName.trim();
    const district = this.newDistrict.trim();
    const noiseLevel = this.newNoiseLevel;
    if (!name || !district || noiseLevel === null || !Number.isFinite(noiseLevel)
        || noiseLevel < 0 || noiseLevel > 200) {
      this.message = 'Вкажіть назву, район і рівень шуму від 0 до 200 дБ.';
      return;
    }
    this.sensors.push({ id: this.nextId++, name, district, noiseLevel, status: 'active' });
    this.newName = '';
    this.newDistrict = '';
    this.newNoiseLevel = null;
    this.message = '';
  }

  toggleStatus(id: number): void {
    const sensor = this.sensors.find(item => item.id === id);
    if (sensor) {
      sensor.status = sensor.status === 'active' ? 'inactive' : 'active';
    }
  }

  deleteSensor(id: number): void {
    this.sensors = this.sensors.filter(sensor => sensor.id !== id);
  }
}
