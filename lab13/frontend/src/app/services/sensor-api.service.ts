import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Sensor, SensorInput, SensorQuery, SensorPage, Summary }
  from '../models/sensor';

@Injectable({ providedIn: 'root' })
export class SensorApiService {
  private http = inject(HttpClient);
  private url = environment.apiUrl;

  private params(query: SensorQuery): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && String(value).trim() !== '') {
        params = params.set(key, String(value).trim());
      }
    }
    return params;
  }
  list() {
    return this.http.get<Sensor[]>(this.url);
  }
  get(id: string) {
    return this.http.get<Sensor>(`${this.url}/${id}`);
  }
  create(body: SensorInput) {
    return this.http.post<Sensor>(this.url, body);
  }
  update(id: string, body: Partial<SensorInput>) {
    return this.http.patch<Sensor>(`${this.url}/${id}`, body);
  }
  remove(id: string) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
  search(query: SensorQuery) {
    return this.http.get<SensorPage>(`${this.url}/search`, {
      params: this.params(query)
    });
  }
  summary() {
    return this.http.get<Summary>(`${this.url}/statistics/summary`);
  }
}
