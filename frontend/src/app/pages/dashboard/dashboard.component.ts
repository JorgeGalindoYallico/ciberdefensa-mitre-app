import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

interface DashboardEventRow {
  id?: number;
  date: string;
  type: string;
  description: string;
  origin: string;
  username?: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string;
  status: string;
  riskScore?: number;
}

interface DayPoint {
  date: string;
  label: string;
  count: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <div class="page">
    <div class="page-title">
      <div>
        <h1>Dashboard Principal</h1>
        <p>Eventos reales registrados en el sistema y actualizados desde PostgreSQL.</p>
        <p class="subtle" *ngIf="lastUpdated" style="font-size:12px;margin-top:6px">Última actualización: {{ lastUpdated }}</p>
      </div>
      <button class="btn outline" (click)="loadDashboard()" [disabled]="refreshing">
        {{ refreshing ? 'Actualizando...' : '↻ Actualizar dashboard' }}
      </button>
    </div>

    <div class="grid cols-4">
      <div class="kpi"><div class="kpi-icon bg-blue">✓</div><div><div class="label">Eventos Totales</div><div class="value">{{ stats.totalEvents }}</div><div class="trend good">{{ stats.eventsTrendText }}</div></div></div>
      <div class="kpi"><div class="kpi-icon bg-critical">⚠</div><div><div class="label">Alertas Activas</div><div class="value">{{ stats.activeAlerts }}</div><div class="trend up">Abiertas / en revisión</div></div></div>
      <div class="kpi"><div class="kpi-icon bg-high">!</div><div><div class="label">Eventos Críticos</div><div class="value">{{ stats.criticalAlerts }}</div><div class="trend up">Severidad crítica acumulada</div></div></div>
      <div class="kpi"><div class="kpi-icon bg-low">▣</div><div><div class="label">Sistemas Monitoreados</div><div class="value">{{ stats.systemsMonitored }}</div><div class="trend neutral">Activos registrados</div></div></div>
    </div>

    <div class="card agent-summary">
      <h3>Agente de monitoreo, filtro y correlación preventiva</h3>
      <p>La aplicación recopila eventos del sistema operativo, procesos y conexiones de red. El backend Spring Boot analiza los eventos con reglas y MITRE ATT&amp;CK, filtra indicios de exfiltración y correlaciona señales aisladas para detectar cadenas preventivas antes de una fuga de datos.</p>
      <div class="agent-flow"><span>Agente</span><b>→</b><span>Reglas MITRE</span><b>→</b><span>Correlación Preventiva</span><b>→</b><span>PostgreSQL</span><b>→</b><span>Angular</span><a routerLink="/correlacion-preventiva">Ver motor innovador ›</a></div>
    </div>

    <div class="grid cols-2">
      <div class="card">
        <h3>Eventos por Nivel de Riesgo</h3>
        <div class="grid cols-2" style="align-items:center">
          <div class="donut dynamic-donut" [style.background]="donutGradient">
            <div class="donut-center">{{ severityTotal }}<span>Total</span></div>
          </div>
          <div class="legend">
            <div class="legend-row" *ngFor="let row of severityRows">
              <span class="mini-dot" [style.background]="row.color"></span>
              <span>{{ row.label }}</span>
              <strong>{{ row.percent }}% ({{ row.count }})</strong>
            </div>
          </div>
        </div>
      </div>
      <div class="card">
        <h3>Eventos por Día <span class="subtle" style="font-size:13px">(Últimos 7 días reales)</span></h3>
        <svg class="line-chart" viewBox="0 0 620 230" preserveAspectRatio="none">
          <g stroke="#e6edf6" stroke-width="1">
            <path d="M45 20H600M45 70H600M45 120H600M45 170H600"/>
            <path d="M45 20V190M137 20V190M229 20V190M321 20V190M413 20V190M505 20V190M600 20V190"/>
          </g>
          <g fill="#64748b" font-size="12">
            <text x="10" y="174">{{ yLabels[0] }}</text>
            <text x="10" y="124">{{ yLabels[1] }}</text>
            <text x="10" y="74">{{ yLabels[2] }}</text>
            <text x="10" y="24">{{ yLabels[3] }}</text>
            <text *ngFor="let p of linePoints; let i = index" [attr.x]="p.x - 22" y="216">{{ p.label }}</text>
          </g>
          <polyline *ngIf="linePoints.length" fill="none" stroke="#0b5cff" stroke-width="4" [attr.points]="linePolyline"/>
          <g fill="#0b5cff">
            <circle *ngFor="let p of linePoints" [attr.cx]="p.x" [attr.cy]="p.y" r="5"/>
          </g>
        </svg>
        <p class="subtle" style="font-size:12px;margin-top:8px">Se actualiza automáticamente cada 10 segundos.</p>
      </div>
    </div>

    <div class="grid cols-2">
      <div class="table-card">
        <h3>Últimas Alertas / Eventos</h3>
        <div class="table-wrap"><table><thead><tr><th>Fecha / Hora</th><th>Tipo</th><th>Descripción</th><th>Nivel</th></tr></thead><tbody>
          <tr *ngFor="let a of latestEvents">
            <td>{{a.date}}</td>
            <td>{{a.type}}</td>
            <td>{{a.description}}</td>
            <td><span class="badge" [ngClass]="a.severity">{{ severityLabel(a.severity) }}</span></td>
          </tr>
          <tr *ngIf="!latestEvents.length"><td colspan="4" class="subtle">Todavía no hay eventos registrados.</td></tr>
        </tbody></table></div>
        <p><a routerLink="/alerts" style="color:var(--blue);font-weight:800">Ver todas las alertas ›</a></p>
      </div>
      <div class="table-card">
        <h3>Eventos Críticos Recientes</h3>
        <div class="table-wrap"><table><thead><tr><th>Fecha / Hora</th><th>Tipo de Evento</th><th>Origen</th><th>Estado</th></tr></thead><tbody>
          <tr *ngFor="let e of criticalEventsRecent">
            <td>{{e.date}}</td>
            <td>{{e.type}}</td>
            <td>{{e.origin}}</td>
            <td><span class="badge" [ngClass]="statusClass(e.status)">{{ statusLabel(e.status) }}</span></td>
          </tr>
          <tr *ngIf="!criticalEventsRecent.length"><td colspan="4" class="subtle">No hay eventos críticos recientes.</td></tr>
        </tbody></table></div>
        <p><a routerLink="/events" style="color:var(--blue);font-weight:800">Ver todos los eventos críticos ›</a></p>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .agent-summary{border-color:#bfd4ff;background:linear-gradient(135deg,#fff,#f4f8ff)}
    .agent-summary p{margin:0 0 12px;color:#415a78;line-height:1.5}
    .agent-flow{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    .agent-flow span{background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px 12px;font-weight:850;font-size:12px}
    .agent-flow b{color:var(--blue)}.agent-flow a{color:var(--blue);font-weight:900;margin-left:8px}
    .dynamic-donut{transition:background .25s ease}
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  refreshing = false;
  private intervalId?: number;
  lastUpdated = '';

  stats = {
    totalEvents: 0,
    activeAlerts: 0,
    criticalAlerts: 0,
    openIncidents: 0,
    systemsMonitored: 0,
    eventsTrendText: 'Sin datos'
  };

  severityRows = [
    { key: 'CRITICAL', label: 'Crítico', count: 0, percent: 0, color: '#ff3b42' },
    { key: 'HIGH', label: 'Alto', count: 0, percent: 0, color: '#ff7a1a' },
    { key: 'MEDIUM', label: 'Medio', count: 0, percent: 0, color: '#f6b800' },
    { key: 'LOW', label: 'Bajo', count: 0, percent: 0, color: '#0b5cff' }
  ];
  severityTotal = 0;
  donutGradient = 'conic-gradient(#e6edf6 0 100%)';

  eventsByDay: DayPoint[] = [];
  linePoints: Array<{ x: number; y: number; label: string; count: number }> = [];
  linePolyline = '';
  yLabels = [0, 0, 0, 0];

  latestEvents: DashboardEventRow[] = [];
  criticalEventsRecent: DashboardEventRow[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadDashboard();
    this.intervalId = window.setInterval(() => this.loadDashboard(true), 10000);
  }

  ngOnDestroy(): void {
    if (this.intervalId) window.clearInterval(this.intervalId);
  }

  loadDashboard(silent = false): void {
    if (!silent) this.refreshing = true;
    this.api.get<any>('/dashboard', { t: Date.now() }).subscribe({
      next: data => {
        this.stats = {
          totalEvents: Number(data?.totalEvents ?? 0),
          activeAlerts: Number(data?.activeAlerts ?? 0),
          criticalAlerts: Number(data?.criticalAlerts ?? 0),
          openIncidents: Number(data?.openIncidents ?? 0),
          systemsMonitored: Number(data?.systemsMonitored ?? 0),
          eventsTrendText: data?.eventsTrendText ?? 'Sin cambios'
        };
        this.lastUpdated = data?.lastUpdated ?? new Date().toLocaleString();
        this.applySeverity(data?.eventsBySeverity ?? {});
        this.applyDayChart(data?.eventsByDay ?? []);
        this.latestEvents = (data?.latestEvents ?? []).map((row: any) => this.normalizeRow(row));
        this.criticalEventsRecent = (data?.criticalEventsRecent ?? []).map((row: any) => this.normalizeRow(row));
        this.refreshing = false;
      },
      error: () => {
        this.refreshing = false;
      }
    });
  }

  private applySeverity(map: Record<string, number>): void {
    this.severityRows = this.severityRows.map(row => ({ ...row, count: Number(map[row.key] ?? 0) }));
    this.severityTotal = this.severityRows.reduce((sum, row) => sum + row.count, 0);
    this.severityRows = this.severityRows.map(row => ({
      ...row,
      percent: this.severityTotal ? Math.round((row.count * 100) / this.severityTotal) : 0
    }));
    if (!this.severityTotal) {
      this.donutGradient = 'conic-gradient(#e6edf6 0 100%)';
      return;
    }
    let start = 0;
    const parts = this.severityRows.map(row => {
      const end = start + (row.count * 100) / this.severityTotal;
      const part = `${row.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
      start = end;
      return part;
    });
    this.donutGradient = `conic-gradient(${parts.join(', ')})`;
  }

  private applyDayChart(days: DayPoint[]): void {
    this.eventsByDay = days.map(day => ({
      date: day.date,
      label: day.label,
      count: Number(day.count ?? 0)
    }));
    const maxCount = Math.max(1, ...this.eventsByDay.map(day => day.count));
    const chartLeft = 45;
    const chartRight = 600;
    const chartTop = 20;
    const chartBottom = 190;
    const width = chartRight - chartLeft;
    const height = chartBottom - chartTop;
    const step = this.eventsByDay.length > 1 ? width / (this.eventsByDay.length - 1) : 0;
    this.linePoints = this.eventsByDay.map((day, index) => {
      const x = this.eventsByDay.length > 1 ? chartLeft + step * index : (chartLeft + chartRight) / 2;
      const y = chartBottom - (day.count / maxCount) * height;
      return { x: Math.round(x), y: Math.round(y), label: day.label, count: day.count };
    });
    this.linePolyline = this.linePoints.map(point => `${point.x},${point.y}`).join(' ');
    this.yLabels = [
      Math.round(maxCount * 0.25),
      Math.round(maxCount * 0.50),
      Math.round(maxCount * 0.75),
      maxCount
    ];
  }

  private normalizeRow(row: any): DashboardEventRow {
    return {
      id: row?.id,
      date: row?.date ?? '-',
      type: row?.type ?? 'EVENTO',
      description: row?.description ?? 'Sin descripción',
      origin: row?.origin ?? 'Sin origen',
      username: row?.username ?? 'Sin usuario',
      severity: row?.severity ?? 'MEDIUM',
      status: row?.status ?? 'PENDING',
      riskScore: Number(row?.riskScore ?? 0)
    };
  }

  severityLabel(severity: string): string {
    const labels: Record<string, string> = { CRITICAL: 'Crítico', HIGH: 'Alto', MEDIUM: 'Medio', LOW: 'Bajo' };
    return labels[severity] ?? severity;
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = { PENDING: 'Pendiente', SUSPICIOUS: 'Detectado', RESOLVED: 'Resuelto', FALSE_POSITIVE: 'Falso positivo', OPEN: 'Abierto' };
    return labels[status] ?? status;
  }

  statusClass(status: string): string {
    if (status === 'SUSPICIOUS' || status === 'RESOLVED' || status === 'OPEN') return 'detectado';
    if (status === 'PENDING') return 'PENDING';
    return status;
  }
}
