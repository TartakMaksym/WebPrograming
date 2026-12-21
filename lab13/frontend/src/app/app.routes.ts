import { Routes } from '@angular/router';
import { SensorsComponent } from './sensors/sensors.component';

export const routes: Routes = [
  {path:'sensors',component:SensorsComponent},
  {path:'',pathMatch:'full',redirectTo:'sensors'},
  {path:'**',redirectTo:'sensors'}
];
