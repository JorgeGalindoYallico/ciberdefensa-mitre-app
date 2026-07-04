import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/api.service';

interface DirectorReport {
  title: string;
  subtitle: string;
  sender: string;
  date: string;
  time: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'Nuevo' | 'Pendiente' | 'Revisado';
  icon: string;
  summary?: string;
  recommendation?: string;
  dataAtRisk?: string;
  riskScore?: number;
}

@Component({
  selector: 'app-director-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="director-shell">
  <div class="director-title">
    <div>
      <h1>Panel Ejecutivo de Reportes</h1>
      <p>Centraliza los reportes ejecutivos, resúmenes de incidentes y alertas preventivas del equipo de TI.</p>
    </div>
    <div class="director-sync">Actualizado<br><strong>hace 2 min</strong></div>
  </div>

  <div class="director-kpis">
    <section class="director-kpi blue"><span>▤</span><div><strong>24</strong><p>Reportes recibidos<br><em>este mes</em></p><small>↑ 18% vs. mes anterior</small></div></section>
    <section class="director-kpi red"><span>⚠</span><div><strong>3</strong><p>Incidentes críticos<br><em>activos</em></p><small>↓ 1 vs. semana anterior</small></div></section>
    <section class="director-kpi orange"><span>🔔</span><div><strong>7</strong><p>Alertas pendientes<br><em>por revisar</em></p><small>↑ 2 vs. ayer</small></div></section>
    <section class="director-kpi green"><span>🛡</span><div><strong>Bueno</strong><p>Estado general<br><em>de seguridad</em></p><small>Estable y controlado</small></div></section>
  </div>

  <div class="director-grid">
    <section class="director-card report-inbox">
      <div class="card-head"><h2>Bandeja de reportes</h2><span>24 nuevos</span><button>Filtrar ⌄</button></div>
      <button *ngFor="let report of reports; let i = index" class="report-row" [class.active]="i === selectedIndex" (click)="selectedIndex = i">
        <div class="report-icon" [ngClass]="report.severity">{{ report.icon }}</div>
        <div>
          <strong>{{ report.title }}</strong>
          <small>{{ report.subtitle }}</small>
          <em>De: {{ report.sender }}</em>
          <span class="severity-pill" [ngClass]="report.severity">{{ severityLabel(report.severity) }}</span>
        </div>
        <aside>
          <time>{{ report.date }}<br>{{ report.time }}</time>
          <b [ngClass]="statusClass(report.status)">{{ report.status }}</b>
        </aside>
      </button>
      <button class="director-link">Ver todos los reportes ›</button>
    </section>

    <section class="director-card analytics">
      <div class="card-head"><h2>Panorama de seguridad institucional</h2><button>Incidentes ⌄</button></div>
      <div class="chart-box">
        <h3>Tendencia de incidentes últimos 6 semanas</h3>
        <svg viewBox="0 0 640 220" class="line-chart" aria-label="Tendencia de incidentes">
          <defs><linearGradient id="lineGlow" x1="0" x2="1"><stop offset="0" stop-color="#1d7cff"/><stop offset="1" stop-color="#66d9ff"/></linearGradient></defs>
          <g class="grid-lines">
            <line x1="40" y1="35" x2="610" y2="35"/><line x1="40" y1="75" x2="610" y2="75"/><line x1="40" y1="115" x2="610" y2="115"/><line x1="40" y1="155" x2="610" y2="155"/><line x1="40" y1="195" x2="610" y2="195"/>
          </g>
          <polyline points="60,145 160,110 260,155 360,88 470,130 585,165" fill="none" stroke="url(#lineGlow)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <g class="points"><circle cx="60" cy="145"/><circle cx="160" cy="110"/><circle cx="260" cy="155"/><circle cx="360" cy="88"/><circle cx="470" cy="130"/><circle cx="585" cy="165"/></g>
          <g class="values"><text x="55" y="130">8</text><text x="154" y="94">11</text><text x="255" y="140">7</text><text x="352" y="72">13</text><text x="466" y="115">9</text><text x="580" y="150">6</text></g>
          <g class="labels"><text x="42" y="215">Sem 20</text><text x="142" y="215">Sem 21</text><text x="242" y="215">Sem 22</text><text x="342" y="215">Sem 23</text><text x="452" y="215">Sem 24</text><text x="562" y="215">Sem 25</text></g>
        </svg>
      </div>
      <div class="mini-analytics">
        <div class="donut-card"><h3>Tipos de alertas este mes</h3><div class="director-donut"><strong>24</strong><small>Total</small></div><ul><li><span class="blue-dot"></span>Intentos de intrusión 35%</li><li><span class="orange-dot"></span>Malware / Amenazas 25%</li><li><span class="red-dot"></span>Acceso no autorizado 20%</li><li><span class="green-dot"></span>Vulnerabilidades 12%</li></ul></div>
        <div class="donut-card"><h3>Distribución de riesgo</h3><div class="director-donut risk"><strong>72%</strong><small>Riesgo bajo</small></div><ul><li><span class="green-dot"></span>Bajo 72%</li><li><span class="orange-dot"></span>Medio 20%</li><li><span class="red-dot"></span>Alto 8%</li></ul></div>
      </div>
      <div class="bar-card"><h3>Evolución de reportes</h3><div class="bars"><span style="--h:45%"><b>18</b></span><span style="--h:56%"><b>22</b></span><span style="--h:72%"><b>28</b></span><span style="--h:66%"><b>26</b></span><span style="--h:82%"><b>31</b></span><span style="--h:62%"><b>24</b></span></div><div class="months"><span>Ene</span><span>Feb</span><span>Mar</span><span>Abr</span><span>May</span><span>Jun</span></div></div>
    </section>

    <section class="director-card detail">
      <div class="card-head"><h2>Detalle del reporte seleccionado</h2><span class="severity-pill" [ngClass]="selected.severity">{{ severityLabel(selected.severity) }}</span></div>
      <div class="detail-title"><span class="detail-alert">⚠</span><div><h3>{{ selected.title }}</h3><p>{{ selected.subtitle }}</p><small>Fecha: {{ selected.date }}, {{ selected.time }}</small></div></div>
      <div class="detail-grid">
        <div><small>Activo afectado</small><strong>{{ selected.dataAtRisk || 'Servidor académico' }}</strong></div>
        <div><small>Enviado por</small><strong>{{ selected.sender }}</strong></div>
        <div><small>Usuario relacionado</small><strong>jrodriguez&#64;colegio.edu.pe</strong></div>
        <div><small>Categoría</small><strong>{{ selected.riskScore ? ('Correlación preventiva ' + selected.riskScore + '/100') : 'Seguridad de datos' }}</strong></div>
        <div><small>Origen</small><strong>Sistema de monitoreo TI</strong></div>
        <div><small>ID del reporte</small><strong>REP-2026-06230-001</strong></div>
      </div>
      <h3>Resumen ejecutivo</h3>
      <p class="executive-copy">{{ selected.summary || 'Se detectó un posible acceso no autorizado a archivos sensibles en el servidor académico mediante credenciales válidas de un usuario interno. La actividad fue contenida y no se evidenció extracción de información. El evento se encuentra bajo investigación.' }}</p>
      <h3>Recomendaciones del equipo de TI</h3>
      <ul class="checks"><li>{{ selected.recommendation || 'Reforzar políticas de acceso y revisión de permisos.' }}</li><li>Obligar cambio de contraseña del usuario involucrado.</li><li>Monitorear actividad del servidor académico por 72 horas adicionales.</li></ul>
      <h3>Acciones sugeridas</h3>
      <ul class="checks"><li>Revisar con el área académica si existen accesos legítimos asociados.</li><li>Solicitar al equipo TI seguimiento y validación forense.</li></ul>
      <div class="director-actions"><button>✓<span>Marcar<br>revisado</span></button><button class="orange">▣<span>Solicitar<br>seguimiento</span></button><button (click)="downloadPdf()">⇩<span>Descargar<br>PDF</span></button><button>💬<span>Enviar<br>observación</span></button></div>
    </section>
  </div>
</div>
  `,
  styles: [`
    .director-shell{margin:-22px -26px -34px;padding:28px;min-height:calc(100vh - 74px);background:radial-gradient(circle at 28% 10%,rgba(12,91,255,.26),transparent 32%),linear-gradient(135deg,#03142e 0%,#041f45 58%,#021022 100%);color:#eaf4ff}.director-title{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:22px}.director-title h1{font-size:34px;line-height:1;margin:0 0 8px;font-weight:950;letter-spacing:-.03em}.director-title p{margin:0;color:#a9bdd6}.director-sync{border:1px solid rgba(94,156,255,.25);background:rgba(3,25,55,.8);border-radius:14px;padding:12px 16px;color:#a9bdd6;text-align:right}.director-sync strong{color:#fff}.director-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-bottom:20px}.director-kpi{position:relative;overflow:hidden;border:1px solid rgba(70,139,255,.18);background:rgba(8,35,76,.75);box-shadow:0 18px 40px rgba(0,0,0,.25);border-radius:18px;padding:24px;display:flex;align-items:center;gap:18px}.director-kpi:before{content:'';position:absolute;left:0;top:18px;bottom:18px;width:4px;border-radius:999px;background:#1b83ff}.director-kpi.red:before{background:#ff4b5d}.director-kpi.orange:before{background:#ffad33}.director-kpi.green:before{background:#24d48c}.director-kpi span{width:58px;height:58px;border-radius:16px;display:grid;place-items:center;font-size:30px;background:rgba(39,126,255,.12);color:#45a2ff}.director-kpi.red span{color:#ff5969}.director-kpi.orange span{color:#ffad33}.director-kpi.green span{color:#27dd91}.director-kpi strong{display:block;font-size:32px;color:#fff}.director-kpi p{margin:4px 0;color:#e2edff;font-weight:800}.director-kpi em{font-style:normal;color:#b3c6dd;font-weight:700}.director-kpi small{font-weight:850;color:#28d992}.director-kpi.red small{color:#ff6977}.director-kpi.orange small{color:#ffb23e}.director-grid{display:grid;grid-template-columns:430px 1fr 560px;gap:18px}.director-card{border:1px solid rgba(72,143,255,.18);border-radius:18px;background:rgba(6,30,65,.78);box-shadow:0 20px 48px rgba(0,0,0,.28),inset 0 0 0 1px rgba(255,255,255,.02);padding:18px;min-width:0}.card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.card-head h2{font-size:18px;margin:0;color:#fff}.card-head span{border:1px solid rgba(45,133,255,.35);background:rgba(22,82,173,.24);color:#73b5ff;border-radius:999px;padding:6px 10px;font-weight:900;font-size:12px}.card-head button{border:1px solid rgba(255,255,255,.12);background:rgba(4,22,48,.75);color:#d9ebff;border-radius:10px;padding:8px 12px;font-weight:850}.report-inbox{display:flex;flex-direction:column;gap:10px}.report-row{width:100%;border:1px solid rgba(73,137,247,.12);background:rgba(9,38,82,.58);border-radius:14px;padding:14px;display:grid;grid-template-columns:46px 1fr 96px;gap:12px;text-align:left;color:#e9f3ff;transition:.15s}.report-row:hover,.report-row.active{border-color:#1b7fff;background:rgba(17,70,145,.58);box-shadow:0 0 0 1px rgba(18,120,255,.2)}.report-row strong{display:block;font-size:14px;color:#fff}.report-row small,.report-row em{display:block;color:#a9bdd6;font-size:12px;margin-top:4px;font-style:normal}.report-row aside{text-align:right}.report-row time{font-size:12px;color:#c4d6eb}.report-row b{display:inline-block;margin-top:18px;border-radius:8px;padding:6px 10px;font-size:12px}.status-new{background:rgba(25,112,255,.18);color:#5da7ff}.status-pending{background:rgba(255,169,41,.15);color:#ffb449}.status-reviewed{background:rgba(36,210,139,.13);color:#34e297}.report-icon{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:22px}.report-icon.CRITICAL,.severity-pill.CRITICAL{background:rgba(255,58,78,.12);color:#ff5a6b;border-color:rgba(255,82,102,.38)}.report-icon.HIGH,.severity-pill.HIGH{background:rgba(255,153,44,.13);color:#ffaf48;border-color:rgba(255,174,80,.38)}.report-icon.MEDIUM,.severity-pill.MEDIUM{background:rgba(246,190,55,.13);color:#ffd25f;border-color:rgba(246,190,55,.36)}.report-icon.LOW,.severity-pill.LOW{background:rgba(36,210,139,.13);color:#35dc97;border-color:rgba(36,210,139,.35)}.severity-pill{display:inline-flex;border:1px solid;border-radius:8px;padding:5px 9px;font-weight:950;font-size:11px}.director-link{margin-top:auto;border:1px solid rgba(72,143,255,.25);background:rgba(10,55,118,.42);color:#70b5ff;border-radius:12px;padding:13px;font-weight:900}.analytics{display:grid;gap:14px}.chart-box,.donut-card,.bar-card{border:1px solid rgba(72,143,255,.12);border-radius:14px;background:rgba(4,22,48,.45);padding:14px}.chart-box h3,.donut-card h3,.bar-card h3,.detail h3{margin:0 0 12px;font-size:14px;color:#d9ebff}.line-chart{width:100%;height:210px}.grid-lines line{stroke:rgba(169,189,214,.14)}.points circle{r:7;fill:#cfe7ff;stroke:#1584ff;stroke-width:4}.values text,.labels text{fill:#b8cae2;font-size:14px;font-weight:800}.mini-analytics{display:grid;grid-template-columns:1fr 1fr;gap:14px}.donut-card{display:grid;grid-template-columns:115px 1fr;gap:14px;align-items:center}.donut-card h3{grid-column:1/-1}.director-donut{width:110px;height:110px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#1678ff 0 35%,#fb7d35 35% 60%,#ff3d58 60% 80%,#36d399 80% 92%,#7f5cff 92% 100%);position:relative}.director-donut.risk{background:conic-gradient(#36d399 0 72%,#ffb43e 72% 92%,#ff4357 92% 100%)}.director-donut:after{content:'';position:absolute;inset:22px;border-radius:50%;background:#061a39}.director-donut strong,.director-donut small{position:relative;z-index:1;grid-area:1/1;text-align:center}.director-donut strong{font-size:22px;color:#fff}.director-donut small{margin-top:46px;color:#9fb4cf;font-size:11px}.donut-card ul,.checks{list-style:none;padding:0;margin:0;display:grid;gap:8px;color:#bdd0e8;font-size:12px}.donut-card li{display:flex;align-items:center;gap:7px}.blue-dot,.orange-dot,.red-dot,.green-dot{width:9px;height:9px;border-radius:50%;display:inline-block}.blue-dot{background:#187cff}.orange-dot{background:#ff9a30}.red-dot{background:#ff425b}.green-dot{background:#2bd98c}.bars{height:145px;display:flex;align-items:end;gap:26px;padding:14px 12px 0}.bars span{width:30px;height:var(--h);background:linear-gradient(180deg,#2f9bff,#105bd9);border-radius:8px 8px 0 0;display:flex;align-items:flex-start;justify-content:center}.bars b{margin-top:-20px;color:#d9ebff}.months{display:flex;justify-content:space-around;color:#b6c9e1;font-size:12px}.detail-title{display:flex;gap:14px;align-items:flex-start;margin-bottom:18px}.detail-alert{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;background:rgba(255,58,78,.12);color:#ff5a6b;font-size:30px}.detail-title h3{font-size:18px;color:#fff;margin:0 0 4px}.detail-title p,.detail-title small{color:#afc3dc;margin:0}.detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0}.detail-grid div{border-bottom:1px solid rgba(255,255,255,.08);padding-bottom:10px}.detail-grid small{display:block;color:#89a1bf;font-weight:800;margin-bottom:4px}.detail-grid strong{color:#fff}.executive-copy{color:#b9cae0;line-height:1.55}.checks li{position:relative;padding-left:22px}.checks li:before{content:'✓';position:absolute;left:0;color:#33df95;font-weight:900}.director-actions{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:18px}.director-actions button{border:1px solid rgba(77,148,255,.35);background:rgba(13,84,193,.45);color:#eaf4ff;border-radius:14px;padding:14px 10px;font-weight:900;display:grid;place-items:center;gap:8px}.director-actions button:first-child{background:#0d66ff}.director-actions .orange{border-color:rgba(255,172,55,.58);background:rgba(255,148,33,.14);color:#ffb44f}@media(max-width:1450px){.director-grid{grid-template-columns:1fr}.detail{order:3}.director-kpis{grid-template-columns:repeat(2,1fr)}}@media(max-width:760px){.director-shell{margin:-16px;padding:16px}.director-kpis,.mini-analytics,.detail-grid,.director-actions{grid-template-columns:1fr}.report-row{grid-template-columns:42px 1fr}.report-row aside{display:none}}
  `]
})
export class DirectorDashboardComponent implements OnInit {
  selectedIndex = 0;
  reports: DirectorReport[] = [
    { title: 'Reporte de posible filtración de datos', subtitle: 'en entorno académico', sender: 'Administrador TI', date: '30/06/2026', time: '10:41 a. m.', severity: 'CRITICAL', status: 'Nuevo', icon: '⚠' },
    { title: 'Resumen semanal de ciberseguridad', subtitle: '(22 al 28 de junio)', sender: 'Equipo TI', date: '30/06/2026', time: '09:15 a. m.', severity: 'HIGH', status: 'Revisado', icon: '▤' },
    { title: 'Intentos fallidos de autenticación', subtitle: 'en VPN institucional', sender: 'Equipo TI', date: '29/06/2026', time: '06:22 p. m.', severity: 'HIGH', status: 'Pendiente', icon: '🔔' },
    { title: 'Actividad sospechosa en servidor académico', subtitle: 'lectura masiva de archivos', sender: 'Administrador TI', date: '29/06/2026', time: '02:47 p. m.', severity: 'CRITICAL', status: 'Nuevo', icon: '⏱' },
    { title: 'Reporte mensual de vulnerabilidades', subtitle: 'infraestructura institucional', sender: 'Equipo TI', date: '28/06/2026', time: '11:03 a. m.', severity: 'MEDIUM', status: 'Revisado', icon: '▣' },
    { title: 'Simulacro de phishing institucional', subtitle: 'campaña de concientización', sender: 'Equipo TI', date: '27/06/2026', time: '04:36 p. m.', severity: 'LOW', status: 'Revisado', icon: '✓' }
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.get<any>('/correlation/chains').subscribe({
      next: data => {
        const chain = data?.chains?.[0];
        if (!chain) return;
        const dynamicReport: DirectorReport = {
          title: 'Cadena preventiva de exfiltración',
          subtitle: chain.dataAtRisk || 'riesgo académico correlacionado',
          sender: 'Motor de Correlación TI',
          date: this.formatShortDate(chain.lastSeen),
          time: this.formatShortTime(chain.lastSeen),
          severity: chain.level === 'Crítico' ? 'CRITICAL' : chain.level === 'Alto' ? 'HIGH' : 'MEDIUM',
          status: 'Nuevo',
          icon: '🧬',
          summary: chain.directorSummary,
          recommendation: chain.recommendation,
          dataAtRisk: chain.dataAtRisk,
          riskScore: chain.score
        };
        if (!this.reports.some(report => report.title === dynamicReport.title && report.date === dynamicReport.date)) {
          this.reports = [dynamicReport, ...this.reports];
          this.selectedIndex = 0;
        }
      },
      error: () => {}
    });
  }

  private formatShortDate(value?: string): string {
    if (!value) return new Intl.DateTimeFormat('es-PE').format(new Date());
    return new Intl.DateTimeFormat('es-PE').format(new Date(value));
  }

  private formatShortTime(value?: string): string {
    if (!value) return new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    return new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  }

  get selected(): DirectorReport { return this.reports[this.selectedIndex] || this.reports[0]; }

  severityLabel(value: DirectorReport['severity']): string {
    return { CRITICAL: 'Crítico', HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja' }[value];
  }

  statusClass(value: DirectorReport['status']): string {
    return value === 'Nuevo' ? 'status-new' : value === 'Pendiente' ? 'status-pending' : 'status-reviewed';
  }

  downloadPdf(): void {
    this.api.download('/reports/incidents.pdf', 'reporte-ejecutivo-director.pdf');
  }
}
