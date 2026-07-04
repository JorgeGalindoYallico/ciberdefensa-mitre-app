import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

interface AlertRow {
  date: string;
  level: 'Crítico' | 'Alto' | 'Medio' | 'Bajo';
  cls: string;
  type: string;
  desc: string;
  origin: string;
  user: string;
  status: string;
  statusCls: string;
}

interface ApiAlert {
  id?: number;
  title?: string;
  severity?: string;
  riskScore?: number;
  status?: string;
  createdAt?: string;
  recommendation?: string;
  event?: {
    eventType?: string;
    description?: string;
    source?: string;
    username?: string;
    timestamp?: string;
  };
  mitreTechnique?: { techniqueId?: string; techniqueName?: string; tacticName?: string };
}

@Component({ selector: 'app-alerts', standalone: true, imports: [CommonModule, FormsModule], template: `
<div class="page">
  <div class="page-title"><div><h1>Alertas de Seguridad</h1><p>Monitoreo y gestión de alertas generadas por eventos asociados a posible exfiltración de datos</p></div></div>
  <div class="grid cols-4">
    <div class="kpi clickable-card" (click)="setLevel('Crítico')"><div class="kpi-icon bg-critical">!</div><div><div class="label">Alertas Críticas</div><div class="value">{{ countLevel('Crítico') }}</div><div class="trend up">● Requieren atención inmediata</div></div></div>
    <div class="kpi clickable-card" (click)="setLevel('Alto')"><div class="kpi-icon bg-high">⬆</div><div><div class="label">Alertas Altas</div><div class="value">{{ countLevel('Alto') }}</div><div class="trend up">● Requieren atención</div></div></div>
    <div class="kpi clickable-card" (click)="setLevel('Medio')"><div class="kpi-icon bg-medium">!</div><div><div class="label">Alertas Medias</div><div class="value">{{ countLevel('Medio') }}</div><div class="trend neutral">● Monitoreo recomendado</div></div></div>
    <div class="kpi clickable-card" (click)="setLevel('')"><div class="kpi-icon bg-blue">◇</div><div><div class="label">Total de Alertas</div><div class="value">{{ alerts.length }}</div><div class="trend neutral">Eventos filtrados por MITRE</div></div></div>
  </div>
  <div class="filters">
    <div class="filter-field"><label>Buscar alerta</label><input class="input" placeholder="Buscar por descripción, IP, usuario..." [(ngModel)]="keyword"></div>
    <div class="filter-field"><label>Nivel de Riesgo</label><select [(ngModel)]="levelFilter"><option value="">Todos</option><option>Crítico</option><option>Alto</option><option>Medio</option><option>Bajo</option></select></div>
    <div class="filter-field"><label>Estado</label><select [(ngModel)]="statusFilter"><option value="">Todos</option><option>Detectado</option><option>En análisis</option><option>Resuelto</option></select></div>
    <div class="filter-field"><label>Tipo de Alerta</label><select [(ngModel)]="typeFilter"><option value="">Todos</option><option>Exfiltración</option><option>Credenciales</option><option>Recolección</option><option>Conexión externa</option><option>FILE</option><option>NETWORK</option><option>AUTH</option></select></div>
    <div class="filter-field"><label>Fecha desde</label><input class="input" type="date" [(ngModel)]="fromDate"></div>
    <div class="filter-field"><label>Fecha hasta</label><input class="input" type="date" [(ngModel)]="toDate"></div>
    <button class="btn outline" (click)="clearFilters()">Limpiar filtros</button>
    <button class="btn" (click)="loadAlerts()" [disabled]="refreshing">{{ refreshing ? 'Actualizando...' : 'Actualizar' }}</button>
  </div>
  <div class="table-card">
    <div class="tabs">
      <button class="tab" [class.active]="levelFilter===''" (click)="setLevel('')">Todas las Alertas ({{alerts.length}})</button>
      <button class="tab" [class.active]="levelFilter==='Crítico'" (click)="setLevel('Crítico')">Críticas ({{countLevel('Crítico')}})</button>
      <button class="tab" [class.active]="levelFilter==='Alto'" (click)="setLevel('Alto')">Altas ({{countLevel('Alto')}})</button>
      <button class="tab" [class.active]="levelFilter==='Medio'" (click)="setLevel('Medio')">Medias ({{countLevel('Medio')}})</button>
    </div>
    <div class="table-wrap"><table><thead><tr><th>Fecha / Hora</th><th>Nivel</th><th>Tipo de Alerta</th><th>Descripción</th><th>Origen</th><th>Usuario Afectado</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      <tr *ngFor="let a of filtered()"><td>{{a.date}}</td><td><span class="badge" [ngClass]="a.cls">{{a.level}}</span></td><td>{{a.type}}</td><td>{{a.desc}}</td><td>{{a.origin}}</td><td>{{a.user}}</td><td><span class="badge" [ngClass]="a.statusCls">{{a.status}}</span></td><td><button class="btn icon" title="Ver detalle">◉</button></td></tr>
    </tbody></table></div>
    <div *ngIf="filtered().length===0" class="empty">No hay alertas para el filtro seleccionado.</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><span class="subtle">Mostrando {{filtered().length}} alerta(s) del filtro seleccionado</span><div class="pagination"><span class="page-dot active">1</span><span class="page-dot">2</span><span class="page-dot">3</span><span class="page-dot">›</span></div></div>
  </div>
</div>`, styles: [`
  .tabs{gap:0}.tab{border:0;background:transparent;padding:12px 18px 12px 0;margin-right:22px;cursor:pointer}.clickable-card{cursor:pointer;transition:.15s ease}.clickable-card:hover{transform:translateY(-2px);box-shadow:0 16px 34px rgba(15,35,70,.12)}
`]})
export class AlertsComponent implements OnInit {
  keyword = ''; levelFilter = ''; statusFilter = ''; typeFilter = ''; fromDate = ''; toDate = '';
  alerts: AlertRow[] = [];
  refreshing = false;
  refreshMessage = '';

  private demo: AlertRow[] = [
    {date:'07/05/2025 10:24:15',level:'Crítico',cls:'critico',type:'Exfiltración',desc:'Transferencia inusual de datos académicos hacia servicio externo no autorizado',origin:'192.168.1.45',user:'admin',status:'Detectado',statusCls:'detectado'},
    {date:'07/05/2025 10:21:07',level:'Alto',cls:'alto',type:'Credenciales',desc:'Múltiples intentos fallidos asociados a posible fuerza bruta',origin:'192.168.1.88',user:'sistema',status:'En análisis',statusCls:'analisis'},
    {date:'07/05/2025 10:18:42',level:'Alto',cls:'alto',type:'Recolección',desc:'Lectura masiva de archivos antes de posible salida no autorizada',origin:'192.168.1.77',user:'docente.jm',status:'Detectado',statusCls:'detectado'}
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void { this.loadAlerts(); }

  loadAlerts(): void {
    this.refreshing = true;
    this.refreshMessage = '';
    this.api.get<ApiAlert[]>('/alerts', { t: Date.now() }).subscribe({
      next: data => { this.alerts = data && data.length ? data.map(a => this.mapApiAlert(a)) : this.demo; this.refreshing = false; this.refreshMessage = 'Alertas actualizadas.'; },
      error: () => { if (!this.alerts.length) this.alerts = this.demo; this.refreshing = false; this.refreshMessage = 'No se pudo conectar al backend. Se mantiene data de demostración.'; }
    });
  }

  setLevel(level: string): void { this.levelFilter = level; }
  clearFilters(): void { this.keyword=''; this.levelFilter=''; this.statusFilter=''; this.typeFilter=''; this.fromDate=''; this.toDate=''; this.loadAlerts(); }
  countLevel(level: string): number { return this.alerts.filter(a => a.level === level).length; }

  filtered(): AlertRow[] {
    const k = this.keyword.toLowerCase().trim();
    return this.alerts.filter(a =>
      (!k || Object.values(a).join(' ').toLowerCase().includes(k)) &&
      (!this.levelFilter || a.level === this.levelFilter) &&
      (!this.statusFilter || a.status === this.statusFilter) &&
      (!this.typeFilter || a.type === this.typeFilter) &&
      this.matchesDate(a.date)
    );
  }

  private matchesDate(dateLabel: string): boolean {
    if (!this.fromDate && !this.toDate) return true;
    const d = this.parsePeDate(dateLabel);
    if (!d) return true;
    const from = this.fromDate ? new Date(`${this.fromDate}T00:00:00`) : null;
    const to = this.toDate ? new Date(`${this.toDate}T23:59:59`) : null;
    return (!from || d >= from) && (!to || d <= to);
  }

  private parsePeDate(value: string): Date | null {
    const m = value.match(/(\d{2})\/(\d{2})\/(\d{4}).*(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]));
  }

  private mapApiAlert(a: ApiAlert): AlertRow {
    const sev = a.severity || 'MEDIUM';
    const event = a.event || {};
    return {
      date: this.formatDate(a.createdAt || event.timestamp),
      level: this.severityLabel(sev),
      cls: this.severityClass(sev),
      type: this.alertType(a),
      desc: event.description || a.title || 'Alerta preventiva generada por el sistema',
      origin: event.source || 'No especificado',
      user: event.username || 'No especificado',
      status: this.statusLabel(a.status || 'OPEN'),
      statusCls: this.statusClass(a.status || 'OPEN')
    };
  }

  private alertType(a: ApiAlert): string {
    const text = `${a.title || ''} ${a.event?.eventType || ''} ${a.event?.description || ''} ${a.mitreTechnique?.techniqueId || ''}`.toLowerCase();
    if (text.includes('t1567') || text.includes('transferencia') || text.includes('exfil')) return 'Exfiltración';
    if (text.includes('t1119') || text.includes('lectura masiva') || text.includes('recolección')) return 'Recolección';
    if (text.includes('t1110') || text.includes('auth') || text.includes('intentos')) return 'Credenciales';
    if (text.includes('network') || text.includes('externo')) return 'Conexión externa';
    return a.event?.eventType || a.title || 'Alerta';
  }

  private severityLabel(sev: string): 'Crítico' | 'Alto' | 'Medio' | 'Bajo' {
    const map: Record<string, 'Crítico' | 'Alto' | 'Medio' | 'Bajo'> = { CRITICAL:'Crítico', HIGH:'Alto', MEDIUM:'Medio', LOW:'Bajo' };
    return map[sev] || 'Medio';
  }
  private severityClass(sev: string): string { return ({ CRITICAL:'critico', HIGH:'alto', MEDIUM:'medio', LOW:'bajo' } as Record<string,string>)[sev] || 'medio'; }
  private statusLabel(status: string): string { return ({ OPEN:'Detectado', IN_REVIEW:'En análisis', RESOLVED:'Resuelto', FALSE_POSITIVE:'Falso positivo' } as Record<string,string>)[status] || status; }
  private statusClass(status: string): string { return ({ OPEN:'detectado', IN_REVIEW:'analisis', RESOLVED:'cerrado', FALSE_POSITIVE:'info' } as Record<string,string>)[status] || 'analisis'; }
  private formatDate(value?: string): string { return new Intl.DateTimeFormat('es-PE', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }).format(value ? new Date(value) : new Date()); }
}
