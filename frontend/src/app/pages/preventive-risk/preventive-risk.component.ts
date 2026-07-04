import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

interface ComponentScore { name: string; value: number; detail: string; }
interface RiskItem {
  id: string;
  eventId?: number;
  event: string;
  user: string;
  asset: string;
  data: string;
  mitre: string;
  tactic: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | string;
  score: number;
  level: 'Crítico' | 'Alto' | 'Medio' | 'Bajo' | string;
  frequency: string;
  channel: string;
  action: string;
  explanation: string;
  components: ComponentScore[];
}
interface RiskSummary {
  maxScore?: number;
  prioritizedEvents?: number;
  sensitiveDataCount?: number;
  suggestedActions?: number;
  traffic?: Record<string, number>;
  riskItems?: RiskItem[];
}

@Component({ selector: 'app-preventive-risk', standalone: true, imports: [CommonModule, FormsModule], template: `
<div class="page">
  <div class="page-title">
    <div>
      <h1>Riesgo Preventivo Escolar</h1>
      <p>Índice Preventivo de Filtración Escolar para priorizar eventos antes de que se conviertan en fuga de datos</p>
    </div>
    <span class="innovation-badge">Módulo innovador de tesis</span>
  </div>

  <div class="grid cols-4">
    <div class="kpi"><div class="kpi-icon bg-critical">{{ maxScore }}</div><div><div class="label">IPFE máximo</div><div class="value">{{ maxScore }}/100</div><div class="trend up">{{ maxLevel() }}</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-high">{{ items.length }}</div><div><div class="label">Eventos priorizados</div><div class="value">{{ items.length }}</div><div class="trend neutral">Vinculados a exfiltración</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-medium">{{ sensitiveDataCount }}</div><div><div class="label">Datos sensibles</div><div class="value">{{ sensitiveDataCount }}</div><div class="trend up">Estudiantes / notas / credenciales</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-low">✓</div><div><div class="label">Acciones sugeridas</div><div class="value">{{ suggestedActions }}</div><div class="trend good">Prevención automática</div></div></div>
  </div>

  <div class="grid cols-2">
    <div class="card innovation-card">
      <h3>¿Qué hace este módulo?</h3>
      <p>
        Calcula un puntaje propio llamado <strong>IPFE</strong> considerando severidad, criticidad del activo,
        sensibilidad del dato, técnica MITRE ATT&amp;CK y frecuencia del evento. Este módulo se actualiza con los eventos reales registrados.
      </p>
      <div class="formula-box">
        <span>IPFE</span><b>=</b><em>Severidad</em><b>+</b><em>Activo</em><b>+</b><em>Dato sensible</em><b>+</b><em>MITRE</em><b>+</b><em>Frecuencia</em>
      </div>
      <div class="scale"><div><strong>0-39</strong><span>Bajo</span></div><div><strong>40-69</strong><span>Medio</span></div><div><strong>70-90</strong><span>Alto</span></div><div><strong>91-100</strong><span>Crítico</span></div></div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center"><h3>Semáforo preventivo</h3><button class="btn small outline" (click)="load()" [disabled]="refreshing">{{ refreshing ? 'Actualizando...' : 'Actualizar' }}</button></div>
      <div class="traffic-list">
        <div class="traffic critical"><span></span><div><b>Crítico</b><small>Posible salida de datos o recolección masiva confirmada.</small></div><strong>{{ traffic['Crítico'] || 0 }}</strong></div>
        <div class="traffic high"><span></span><div><b>Alto</b><small>Patrón sospechoso que requiere acción preventiva inmediata.</small></div><strong>{{ traffic['Alto'] || 0 }}</strong></div>
        <div class="traffic medium"><span></span><div><b>Medio</b><small>Evento que debe observarse por repetición o activo sensible.</small></div><strong>{{ traffic['Medio'] || 0 }}</strong></div>
        <div class="traffic low"><span></span><div><b>Bajo</b><small>No se evidencia relación directa con filtración de datos.</small></div><strong>{{ traffic['Bajo'] || 0 }}</strong></div>
      </div>
    </div>
  </div>

  <div class="filters">
    <div class="filter-field"><label>Buscar</label><input class="input" [(ngModel)]="keyword" placeholder="Evento, usuario, activo o MITRE..."></div>
    <div class="filter-field"><label>Nivel IPFE</label><select [(ngModel)]="level"><option value="">Todos</option><option>Crítico</option><option>Alto</option><option>Medio</option><option>Bajo</option></select></div>
    <div class="filter-field"><label>Dato sensible</label><select [(ngModel)]="data"><option value="">Todos</option><option>Datos de estudiantes</option><option>Notas académicas</option><option>Credenciales</option><option>Documentos internos</option><option>Información institucional</option></select></div>
    <div class="filter-field"><label>Técnica MITRE</label><select [(ngModel)]="mitre"><option value="">Todas</option><option>T1567</option><option>T1119</option><option>T1110</option><option>T1078</option><option>T1005</option></select></div>
    <div class="filter-actions"><button class="btn outline" (click)="clear()">Limpiar</button><button class="btn" (click)="load()" [disabled]="refreshing">{{ refreshing ? 'Actualizando...' : 'Actualizar' }}</button></div>
  </div>

  <div class="grid cols-2 main-risk-grid">
    <div class="table-card">
      <h3>Ranking preventivo de filtración</h3>
      <div class="table-wrap"><table><thead><tr><th>IPFE</th><th>Evento</th><th>Dato en riesgo</th><th>MITRE</th><th>Nivel</th><th>Acción</th><th>Ver</th></tr></thead><tbody>
        <tr *ngFor="let item of filtered()" (click)="selected = item" [class.selected-row]="selected?.id === item.id">
          <td><div class="score-pill" [ngClass]="scoreClass(item.score)">{{ item.score }}</div></td>
          <td><strong>{{ item.event }}</strong><small>{{ item.user }} · {{ item.asset }}</small></td>
          <td>{{ item.data }}</td>
          <td><span class="mitre-chip">{{ item.mitre }}</span></td>
          <td><span class="badge" [ngClass]="item.severity">{{ item.level }}</span></td>
          <td>{{ item.action }}</td>
          <td><button class="btn small outline" (click)="$event.stopPropagation(); selected=item">Ver</button></td>
        </tr>
      </tbody></table></div>
      <div *ngIf="filtered().length===0" class="empty">No hay eventos preventivos para los filtros seleccionados.</div>
      <p class="subtle" style="margin:12px 0 0">Solo se priorizan eventos con relación directa o indirecta a posible exfiltración.</p>
    </div>

    <div class="card side-panel" *ngIf="selected">
      <div class="detail-head"><div><h3>Detalle explicativo del IPFE</h3><p>{{ selected.id }}</p></div><div class="score-gauge" [ngClass]="scoreClass(selected.score)"><strong>{{ selected.score }}</strong><span>/100</span></div></div>
      <div class="detail-list">
        <div><span>Evento</span><strong>{{ selected.event }}</strong></div><div><span>Usuario</span><strong>{{ selected.user }}</strong></div><div><span>Activo afectado</span><strong>{{ selected.asset }}</strong></div><div><span>Dato sensible</span><strong>{{ selected.data }}</strong></div><div><span>Técnica MITRE</span><strong>{{ selected.mitre }} - {{ selected.tactic }}</strong></div><div><span>Canal sospechoso</span><strong>{{ selected.channel }}</strong></div>
      </div>
      <h3 style="margin-top:6px">Componentes del puntaje</h3>
      <div class="component-bars"><div *ngFor="let c of selected.components" class="component-row"><div><strong>{{ c.name }}</strong><small>{{ c.detail }}</small></div><div class="component-track"><span [style.width.%]="c.value"></span></div><b>{{ c.value }}</b></div></div>
      <div class="chatbot-box"><strong>Explicación del chatbot preventivo</strong><p>{{ selected.explanation }}</p></div>
      <div class="recommendation-box"><strong>Acción recomendada</strong><p>{{ selected.action }}</p></div>
    </div>
  </div>
</div>
`, styles: [`
  .innovation-badge{align-self:flex-start;background:#f3eaff;color:#6d28d9;border:1px solid #ddd0ff;border-radius:999px;padding:9px 14px;font-weight:900;font-size:13px}.innovation-card p{line-height:1.55;color:#415a78;margin-top:0}.formula-box{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#f7faff;border:1px solid #d8e7ff;border-radius:14px;padding:14px;margin:14px 0}.formula-box span{background:#0b5cff;color:#fff;border-radius:10px;padding:8px 10px;font-weight:900}.formula-box b{color:#0b5cff}.formula-box em{font-style:normal;background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px 11px;font-weight:850}.scale{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.scale div{border:1px solid var(--line);border-radius:12px;padding:10px;background:#fff}.scale strong{display:block;font-size:16px}.scale span{font-size:12px;color:var(--muted);font-weight:800}.traffic-list{display:grid;gap:12px}.traffic{display:grid;grid-template-columns:18px 1fr 46px;gap:12px;align-items:center;border:1px solid var(--line);border-radius:14px;padding:14px;background:#fff}.traffic span{width:16px;height:16px;border-radius:50%;display:block}.traffic b{display:block}.traffic small{display:block;color:var(--muted);font-weight:750;margin-top:3px}.traffic strong{font-size:24px;text-align:right}.traffic.critical span{background:#ff3b42}.traffic.high span{background:#ff7a1a}.traffic.medium span{background:#f6b800}.traffic.low span{background:#16b66a}.main-risk-grid{grid-template-columns:minmax(0,1.25fr) minmax(380px,.75fr)}.selected-row td{background:#f2f7ff!important}.score-pill{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;font-weight:900;border:1px solid}.score-pill.critical,.score-gauge.critical{background:#fff0f0;color:#f21f2c;border-color:#ffc8cc}.score-pill.high,.score-gauge.high{background:#fff5ea;color:#f26a00;border-color:#ffd8b8}.score-pill.medium,.score-gauge.medium{background:#fff9e5;color:#d28b00;border-color:#ffe7a4}.score-pill.low,.score-gauge.low{background:#eafbf2;color:#0f9a5d;border-color:#c9f0db}.mitre-chip{display:inline-flex;border-radius:999px;background:#edf4ff;color:#0b5cff;border:1px solid #cfe0ff;padding:5px 9px;font-weight:900}.table-card small{display:block;color:#64748b;margin-top:4px}.detail-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.detail-head h3{margin-bottom:2px}.detail-head p{margin:0;color:#64748b;font-weight:850}.score-gauge{width:78px;height:78px;border-radius:24px;display:grid;place-items:center;border:1px solid}.score-gauge strong{font-size:30px}.score-gauge span{font-size:12px;font-weight:900;margin-top:-18px}.component-bars{display:grid;gap:11px;margin:12px 0}.component-row{display:grid;grid-template-columns:130px 1fr 34px;align-items:center;gap:12px}.component-row strong{display:block;font-size:12px}.component-row small{display:block;color:#64748b;font-size:11px}.component-track{height:10px;border-radius:99px;background:#eaf1ff;overflow:hidden}.component-track span{display:block;height:100%;background:#0b5cff;border-radius:99px}.chatbot-box,.recommendation-box{background:#f4f8ff;border:1px solid #d9e7ff;border-radius:14px;padding:13px;margin-top:12px}.chatbot-box p,.recommendation-box p{color:#415a78;line-height:1.45;margin:8px 0 0}@media(max-width:950px){.main-risk-grid{grid-template-columns:1fr}.scale{grid-template-columns:repeat(2,1fr)}}
`]})
export class PreventiveRiskComponent implements OnInit {
  keyword = ''; level = ''; data = ''; mitre = '';
  items: RiskItem[] = [];
  selected?: RiskItem;
  refreshing = false;
  refreshMessage = '';
  traffic: Record<string, number> = { 'Crítico': 0, 'Alto': 0, 'Medio': 0, 'Bajo': 0 };
  maxScore = 0;
  sensitiveDataCount = 0;
  suggestedActions = 0;

  private fallback: RiskItem[] = [
    { id:'IPFE-DEMO-0001', event:'Transferencia inusual hacia servicio externo', user:'secretaria@colegio.edu.pe', asset:'SRV-ACA-01 - Servidor académico', data:'Datos de estudiantes', mitre:'T1567', tactic:'Exfiltration Over Web Service', severity:'CRITICAL', score:91, level:'Crítico', frequency:'Demo', channel:'HTTPS externo no autorizado', action:'Bloquear destino externo, revisar permisos y generar incidente preventivo.', explanation:'Caso de demostración preventivo.', components:[{name:'Severidad', value:20, detail:'CRITICAL'}, {name:'Activo', value:20, detail:'Servidor crítico'}, {name:'Dato sensible', value:25, detail:'Datos de estudiantes'}, {name:'MITRE', value:25, detail:'T1567'}, {name:'Frecuencia', value:10, detail:'Demo'}] }
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.refreshing = true;
    this.refreshMessage = '';
    this.api.get<RiskSummary>('/preventive-risk/summary', { t: Date.now() }).subscribe({
      next: data => { this.applySummary(data); this.refreshing = false; this.refreshMessage = 'Riesgo preventivo actualizado.'; },
      error: () => { this.applySummary({ riskItems: this.fallback }); this.refreshing = false; this.refreshMessage = 'No se pudo conectar al backend. Se mantiene data de demostración.'; }
    });
  }

  applySummary(data: RiskSummary): void {
    this.items = data.riskItems && data.riskItems.length ? data.riskItems : this.fallback;
    this.maxScore = data.maxScore ?? Math.max(...this.items.map(i => i.score), 0);
    this.sensitiveDataCount = data.sensitiveDataCount ?? new Set(this.items.map(i => i.data)).size;
    this.suggestedActions = data.suggestedActions ?? this.items.length;
    this.traffic = data.traffic || this.countTraffic(this.items);
    this.selected = this.items[0];
  }

  filtered(): RiskItem[] {
    const k = this.keyword.toLowerCase().trim();
    return this.items.filter(item => {
      const text = [item.event, item.user, item.asset, item.data, item.mitre, item.tactic].join(' ').toLowerCase();
      return (!k || text.includes(k)) && (!this.level || item.level === this.level) && (!this.data || item.data === this.data) && (!this.mitre || item.mitre === this.mitre);
    });
  }
  clear(): void { this.keyword=''; this.level=''; this.data=''; this.mitre=''; }
  maxLevel(): string { if (this.maxScore >= 91) return 'Riesgo crítico'; if (this.maxScore >= 70) return 'Riesgo alto'; if (this.maxScore >= 40) return 'Riesgo medio'; return 'Riesgo bajo'; }
  scoreClass(score: number): string { if (score >= 91) return 'critical'; if (score >= 70) return 'high'; if (score >= 40) return 'medium'; return 'low'; }
  private countTraffic(items: RiskItem[]): Record<string, number> { return { 'Crítico': items.filter(i => i.level==='Crítico').length, 'Alto': items.filter(i => i.level==='Alto').length, 'Medio': items.filter(i => i.level==='Medio').length, 'Bajo': items.filter(i => i.level==='Bajo').length }; }
}
