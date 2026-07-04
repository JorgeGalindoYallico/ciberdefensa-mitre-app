import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

interface AuthLogRow { date:string; user:string; ip:string; origin:string; attempts:number; userAgent?:string; }
interface AuthLogApi { attemptedAt?:string; email?:string; ipAddress?:string; source?:string; reason?:string; userAgent?:string; attempts?:number; grouped?:boolean; }

@Component({selector:'app-auth-logs',standalone:true,imports:[CommonModule, FormsModule],template:`
<div class="page">
  <div class="page-title"><div><h1>Intentos Fallidos de Autenticación</h1><p>Monitorea intentos fallidos que pueden iniciar una cadena de exfiltración por robo de credenciales.</p></div></div>

  <div class="filters" style="grid-template-columns:1fr 1fr 1.15fr 1.1fr 1fr auto auto auto">
    <div class="filter-field"><label>Fecha desde</label><input class="input" type="date" [(ngModel)]="fromDate"></div>
    <div class="filter-field"><label>Fecha hasta</label><input class="input" type="date" [(ngModel)]="toDate"></div>
    <div class="filter-field"><label>Usuario</label><select [(ngModel)]="userFilter"><option value="">Todos los usuarios</option><option *ngFor="let u of uniqueUsers" [value]="u">{{u}}</option></select></div>
    <div class="filter-field"><label>Dirección IP</label><select [(ngModel)]="ipFilter"><option value="">Todas las IP registradas</option><option *ngFor="let ip of uniqueIps" [value]="ip">{{ip}}</option></select></div>
    <div class="filter-field"><label>Resultado</label><select [(ngModel)]="resultFilter"><option value="">Todos</option><option value="Fallido">Fallido</option></select></div>
    <button class="btn outline" (click)="applyFilters()">▽ Aplicar filtros</button><button class="btn outline" (click)="clearFilters()">Limpiar</button><button class="btn" (click)="refresh()" [disabled]="loading">{{loading ? 'Actualizando...' : '↻ Actualizar'}}</button>
  </div>

  <div class="grid cols-4"><div class="kpi"><div class="kpi-icon bg-purple">♙</div><div><div class="label">Cuentas / IP agrupadas</div><div class="value">{{logs.length}}</div><div class="trend good">Sin filas repetidas</div></div></div><div class="kpi"><div class="kpi-icon bg-high">♙</div><div><div class="label">Usuarios Afectados</div><div class="value">{{uniqueUsers.length}}</div><div class="trend good">Cuentas monitoreadas</div></div></div><div class="kpi"><div class="kpi-icon bg-critical">⊘</div><div><div class="label">IPs Sospechosas</div><div class="value">{{uniqueIps.length}}</div><div class="trend up">Revisar bloqueo</div></div></div><div class="kpi"><div class="kpi-icon bg-blue">◷</div><div><div class="label">Último Intento Fallido</div><div class="value" style="font-size:22px">{{logs[0] ? 'Reciente' : 'Sin datos'}}</div><div class="trend neutral">{{logs[0]?.date || 'No registrado'}}</div></div></div></div>

  <div *ngIf="refreshMessage" class="notice"><span>✓</span><span>{{refreshMessage}}</span></div>

  <div class="grid" style="grid-template-columns:1fr 360px">
    <div class="table-card"><h3>Registro de Intentos Fallidos</h3><div class="table-wrap"><table><thead><tr><th>Fecha / Hora</th><th>Usuario</th><th>Dirección IP</th><th>Origen</th><th>Resultado</th><th>N° de Intentos</th><th>Acciones</th></tr></thead><tbody><tr *ngFor="let l of filteredLogs(); let i=index" (click)="selected=l"><td>{{l.date}}</td><td>{{l.user}}</td><td>{{l.ip}}</td><td>{{l.origin}}</td><td><span class="badge critico">Fallido</span></td><td>{{l.attempts}}</td><td><button class="btn icon" (click)="$event.stopPropagation(); selected=l">◉</button></td></tr></tbody></table></div><div class="pagination"><span class="page-dot active">1</span><span class="page-dot">2</span><span class="page-dot">3</span><span class="page-dot">...</span><span class="page-dot">20</span><span class="page-dot">›</span></div></div>
    <div class="card"><h3>Detalle del Intento Seleccionado <span style="float:right">×</span></h3><span class="badge critico">Fallido</span> <strong>Intento fallido de autenticación</strong><div class="detail-list" style="margin-top:16px"><div><span>Fecha / Hora</span><strong>{{selected.date}}</strong></div><div><span>Usuario</span><strong>{{selected.user}}</strong></div><div><span>Dirección IP</span><strong>{{selected.ip}}</strong></div><div><span>Origen</span><strong>{{selected.origin}}</strong></div><div><span>Dispositivo / Navegador</span><strong>{{selected.userAgent || 'Chrome 124 / Windows 10'}}</strong></div><div><span>Número de Intentos</span><strong>{{selected.attempts}} intentos fallidos</strong></div><div><span>Estado IP</span><strong class="badge detectado">Permitida</strong></div><div><span>Relación preventiva</span><strong>Puede indicar MITRE T1110 - Brute Force</strong></div></div><h3 style="margin-top:22px">Acciones</h3><button class="btn outline" style="width:100%;margin-bottom:10px">◇ Marcar como Falso Positivo</button><button class="btn danger" style="width:100%">⌫ Eliminar Registro</button></div>
  </div>
</div>`})
export class AuthLogsComponent implements OnInit{
  fromDate='2025-05-01'; toDate='2025-05-07'; userFilter=''; ipFilter=''; resultFilter=''; loading=false; refreshMessage='';
  logs: AuthLogRow[]=[
    {date:'07/05/2025 10:28:15 AM',user:'admin@colegio.edu.pe',ip:'192.168.1.88',origin:'Panel de Login',attempts:5},
    {date:'07/05/2025 10:21:44 AM',user:'jgarcia@colegio.edu.pe',ip:'203.0.113.45',origin:'VPN',attempts:3},
    {date:'07/05/2025 10:15:02 AM',user:'mvargas@colegio.edu.pe',ip:'45.77.32.18',origin:'Panel de Login',attempts:7},
    {date:'07/05/2025 10:08:31 AM',user:'desconocido',ip:'198.51.100.7',origin:'VPN',attempts:10},
    {date:'07/05/2025 09:58:12 AM',user:'lrojas@colegio.edu.pe',ip:'192.168.1.55',origin:'Panel de Login',attempts:2},
    {date:'07/05/2025 09:45:33 AM',user:'desconocido',ip:'203.0.113.90',origin:'Panel de Login',attempts:6},
    {date:'07/05/2025 09:33:18 AM',user:'soporte@colegio.edu.pe',ip:'192.168.1.102',origin:'VPN',attempts:4},
    {date:'07/05/2025 09:20:09 AM',user:'desconocido',ip:'185.199.110.153',origin:'Panel de Login',attempts:8}
  ];
  selected=this.logs[0];
  constructor(private api: ApiService) {}
  ngOnInit(){ this.refresh(); }
  get uniqueIps(){ return Array.from(new Set(this.logs.map(l=>l.ip))).sort(); }
  get uniqueUsers(){ return Array.from(new Set(this.logs.map(l=>l.user))).sort(); }
  refresh(){
    this.loading=true; this.refreshMessage='';
    this.api.get<AuthLogApi[]>('/auth-logs').subscribe({
      next: data => { if(data && data.length){ this.logs=data.map((x,i)=>this.mapApi(x,i)); this.selected=this.logs[0]; } this.refreshMessage='Registros actualizados correctamente.'; this.loading=false; },
      error: () => { this.refreshMessage='No se pudo conectar al backend. Se mantiene la data de demostración.'; this.loading=false; }
    });
  }
  mapApi(x:AuthLogApi, i:number):AuthLogRow{
    return { date: this.formatDate(x.attemptedAt), user: x.email || 'desconocido', ip: x.ipAddress || '0.0.0.0', origin: x.source || 'Panel de Login', attempts: Math.max(1, Number(x.attempts || 1)), userAgent: x.userAgent || 'Chrome / Windows' };
  }
  formatDate(value?: string){ if(!value) return new Intl.DateTimeFormat('es-PE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date()); return new Intl.DateTimeFormat('es-PE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value)); }
  applyFilters(){
    const visible = this.filteredLogs();
    this.selected = visible[0] || this.selected;
    this.refreshMessage = `Filtros aplicados correctamente. Registros encontrados: ${visible.length}.`;
  }
  clearFilters(){
    this.userFilter=''; this.ipFilter=''; this.resultFilter=''; this.fromDate=''; this.toDate='';
    this.selected = this.logs[0];
    this.refreshMessage = 'Filtros limpiados correctamente.';
  }
  filteredLogs(){
    return this.logs.filter(l=>(!this.ipFilter || l.ip===this.ipFilter)
      && (!this.userFilter || l.user===this.userFilter)
      && (!this.resultFilter || this.resultFilter==='Fallido')
      && this.matchesDate(l.date));
  }
  private matchesDate(dateLabel:string): boolean {
    if(!this.fromDate && !this.toDate) return true;
    const d = this.parseEsDate(dateLabel);
    if(!d) return true;
    const from = this.fromDate ? new Date(`${this.fromDate}T00:00:00`) : null;
    const to = this.toDate ? new Date(`${this.toDate}T23:59:59`) : null;
    return (!from || d >= from) && (!to || d <= to);
  }
  private parseEsDate(value:string): Date | null {
    const m = value.match(/(\d{2})\/(\d{2})\/(\d{4}).*(\d{1,2}):(\d{2})/);
    if(!m) return null;
    return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]), Number(m[4]), Number(m[5]));
  }
}
