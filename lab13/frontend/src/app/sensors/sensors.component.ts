import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { firstValueFrom, forkJoin } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Sensor, Summary, Filters, SensorInput } from '../models/sensor';
import { SensorApiService } from '../services/sensor-api.service';

const defaults = (): Filters => ({search:'',location:'',status:'',sort:'createdAt'});
const blank = (): SensorInput => ({
  name:'', location:'', district:'', status:'active', batteryLevel:50, noiseLevel:45, isOnline:true
});

@Component({
  selector:'app-sensors', standalone:true, imports:[FormsModule,DecimalPipe],
  templateUrl:'./sensors.component.html', styleUrl:'./sensors.component.css'
})
export class SensorsComponent {
  private api = inject(SensorApiService);
  rows = signal<Sensor[]>([]);
  summary = signal<Summary | null>(null);
  total = signal(0);
  busy = signal(false);
  error = signal('');
  editing = signal<string | null>(null);
  draft = blank();
  filters = defaults();

  ngOnInit() { this.reload(); }

  private async refresh() {
    const result = await firstValueFrom(forkJoin({
      page:this.api.search({...this.filters, page:1, limit:100, order:'desc'}), stats:this.api.summary()
    }));
    this.rows.set(result.page.data);
    this.total.set(result.page.pagination.total);
    this.summary.set(result.stats);
  }

  private async run(action?: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    let changed = false;
    try {
      if (action) { await action(); changed = true; }
      await this.refresh();
    } catch (e) {
      const reason = e instanceof HttpErrorResponse && e.status ? 'HTTP ' + e.status : 'Немає зв’язку із сервером';
      this.error.set((changed ? 'Зміни збережено. ' : '') + reason + '. Перевірте дані та натисніть «Оновити».');
    } finally {
      this.busy.set(false);
    }
  }

  reload() { return this.run(); }
  clearFilters() { this.filters = defaults(); this.reload(); }
  cancel() { this.draft = blank(); this.editing.set(null); }

  edit(s: Sensor) {
    const {name,location,district,status,batteryLevel,noiseLevel,isOnline} = s;
    this.draft = {name,location,district:district ?? '',status,batteryLevel,noiseLevel,isOnline};
    this.editing.set(s._id);
    document.getElementById('editor')?.scrollIntoView({block:'start'});
  }

  save() {
    const id = this.editing();
    const data = {...this.draft, name:this.draft.name.trim(), location:this.draft.location.trim(),
      district:this.draft.district?.trim()};
    if (!data.name || !data.location || !Number.isFinite(data.batteryLevel) ||
        data.batteryLevel < 0 || data.batteryLevel > 100 || !Number.isFinite(data.noiseLevel) ||
        data.noiseLevel < 0 || data.noiseLevel > 140) return;
    this.run(async () => {
      if (id) await firstValueFrom(this.api.update(id,data));
      else {
        await firstValueFrom(this.api.create(data));
        this.filters = defaults();
      }
      this.cancel();
    });
  }

  remove(s: Sensor) {
    if (!confirm('Видалити датчик «' + s.name + '»?')) return;
    this.run(async () => {
      await firstValueFrom(this.api.remove(s._id));
      if (this.editing() === s._id) this.cancel();
    });
  }
}
