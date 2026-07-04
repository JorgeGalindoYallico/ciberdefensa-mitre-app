import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/api.service';

interface ChainStep {
  order: number;
  name: string;
  mitre: string;
  technique: string;
  points: number;
  description: string;
  timestamp: string;
}

interface CorrelationChain {
  id: string;
  title: string;
  actor: string;
  user: string;
  score: number;
  level: string;
  steps: ChainStep[];
  lastSeen: string;
  dataAtRisk: string;
  status: string;
  explanation: string;
  recommendation: string;
  directorSummary: string;
}

interface CorrelationSummary {
  module: string;
  innovation: string;
  maxScore: number;
  criticalChains: number;
  highChains: number;
  totalChains: number;
  totalSteps: number;
  chains: CorrelationChain[];
}

@Component({
  selector: 'app-correlation',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="page correlation-page">
  <div class="page-title">
    <div>
      <h1>Correlación Preventiva</h1>
      <p>Motor innovador que une eventos aislados para detectar cadenas tempranas de posible exfiltración escolar.</p>
    </div>
    <div class="actions">
      <button class="btn outline" (click)="load()" [disabled]="refreshing">{{ refreshing ? 'Actualizando...' : 'Actualizar' }}</button>
      <button class="btn" (click)="generateDemo()">Generar cadena demo</button>
    </div>
  </div>

  <div class="innovation-banner">
    <div class="innovation-icon">🧬</div>
    <div>
      <h3>{{ summary?.module || 'Motor de Correlación Preventiva de Exfiltración Escolar' }}</h3>
      <p>{{ summary?.innovation || 'Relaciona intentos fallidos, accesos válidos sospechosos, recolección de archivos y transferencia externa.' }}</p>
    </div>
  </div>

  <div class="grid cols-4">
    <div class="kpi"><div class="kpi-icon bg-critical">{{ summary?.maxScore || 0 }}</div><div><div class="label">Máximo riesgo</div><div class="value">{{ summary?.maxScore || 0 }}/100</div><div class="trend up">Cadena priorizada</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-high">{{ summary?.criticalChains || 0 }}</div><div><div class="label">Cadenas críticas</div><div class="value">{{ summary?.criticalChains || 0 }}</div><div class="trend up">Atención inmediata</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-medium">{{ summary?.totalChains || 0 }}</div><div><div class="label">Cadenas detectadas</div><div class="value">{{ summary?.totalChains || 0 }}</div><div class="trend neutral">Eventos correlacionados</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-low">{{ summary?.totalSteps || 0 }}</div><div><div class="label">Evidencias unidas</div><div class="value">{{ summary?.totalSteps || 0 }}</div><div class="trend good">Técnicas MITRE</div></div></div>
  </div>

  <div class="chain-flow card">
    <h3>Modelo de cadena preventiva</h3>
    <p>El sistema no espera a que ocurra la fuga; identifica señales previas y las une en una secuencia lógica.</p>
    <div class="flow-steps">
      <span><b>1</b>Intentos fallidos<br><em>T1110</em></span>
      <i>→</i>
      <span><b>2</b>Cuenta válida<br><em>T1078</em></span>
      <i>→</i>
      <span><b>3</b>Recolección<br><em>T1119</em></span>
      <i>→</i>
      <span><b>4</b>Transferencia externa<br><em>T1567</em></span>
    </div>
  </div>

  <div class="grid main-grid">
    <div class="table-card">
      <h3>Cadenas preventivas detectadas</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Riesgo</th><th>Usuario</th><th>Dato en riesgo</th><th>Pasos</th><th>Estado</th><th>Ver</th></tr></thead>
        <tbody>
          <tr *ngFor="let chain of chains" [class.selected-row]="selected?.id === chain.id" (click)="selected = chain">
            <td><div class="score-pill" [ngClass]="scoreClass(chain.score)">{{ chain.score }}</div></td>
            <td><strong>{{ chain.user }}</strong><small>{{ chain.id }}</small></td>
            <td>{{ chain.dataAtRisk }}</td>
            <td><span class="step-count">{{ chain.steps.length }} evidencias</span></td>
            <td><span class="badge" [ngClass]="levelClass(chain.level)">{{ chain.level }}</span></td>
            <td><button class="btn small outline" (click)="$event.stopPropagation(); selected = chain">Ver</button></td>
          </tr>
        </tbody>
      </table></div>
      <div *ngIf="chains.length === 0" class="empty">No hay cadenas preventivas registradas.</div>
    </div>

    <div class="card detail-panel" *ngIf="selected">
      <div class="detail-head">
        <div><h3>{{ selected.title }}</h3><p>{{ selected.id }} · {{ selected.status }}</p></div>
        <div class="score-gauge" [ngClass]="scoreClass(selected.score)"><strong>{{ selected.score }}</strong><span>/100</span></div>
      </div>

      <div class="detail-list">
        <div><span>Usuario relacionado</span><strong>{{ selected.user }}</strong></div>
        <div><span>Dato en riesgo</span><strong>{{ selected.dataAtRisk }}</strong></div>
        <div><span>Última evidencia</span><strong>{{ formatDate(selected.lastSeen) }}</strong></div>
        <div><span>Nivel</span><strong>{{ selected.level }}</strong></div>
      </div>

      <h3>Secuencia MITRE ATT&amp;CK</h3>
      <div class="timeline">
        <div class="timeline-item" *ngFor="let step of selected.steps">
          <div class="timeline-number">{{ step.order }}</div>
          <div class="timeline-body">
            <div class="timeline-title"><strong>{{ step.name }}</strong><span>{{ step.points }} pts</span></div>
            <small>{{ step.mitre }} - {{ step.technique }}</small>
            <p>{{ step.description }}</p>
            <em>{{ formatDate(step.timestamp) }}</em>
          </div>
        </div>
      </div>

      <div class="ai-box">
        <strong>Explicación del motor preventivo</strong>
        <p>{{ selected.explanation }}</p>
      </div>
      <div class="recommendation-box">
        <strong>Acción recomendada para TI</strong>
        <p>{{ selected.recommendation }}</p>
      </div>
      <div class="director-box">
        <strong>Resumen ejecutivo para Dirección</strong>
        <p>{{ selected.directorSummary }}</p>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    .actions{display:flex;gap:10px;flex-wrap:wrap}.innovation-banner{display:flex;gap:16px;align-items:center;border:1px solid #b9d4ff;background:linear-gradient(135deg,#eff6ff,#ffffff);border-radius:18px;padding:18px 20px;margin-bottom:18px;box-shadow:0 14px 34px rgba(14,86,180,.08)}.innovation-icon{width:64px;height:64px;border-radius:18px;background:#0b5cff;color:#fff;font-size:32px;display:grid;place-items:center;box-shadow:0 12px 24px rgba(11,92,255,.25)}.innovation-banner h3{margin:0 0 6px;font-size:19px}.innovation-banner p{margin:0;color:#415a78;line-height:1.5}.chain-flow p{margin-top:0;color:#536b88}.flow-steps{display:flex;align-items:stretch;gap:10px;flex-wrap:wrap}.flow-steps span{flex:1;min-width:160px;border:1px solid #d8e7ff;background:#f8fbff;border-radius:14px;padding:14px;font-weight:900;color:#0b2b57}.flow-steps b{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#0b5cff;color:#fff;margin-right:8px}.flow-steps em{font-style:normal;color:#0b5cff;font-size:12px}.flow-steps i{display:grid;place-items:center;color:#0b5cff;font-weight:900;font-style:normal}.main-grid{grid-template-columns:minmax(0,1fr) minmax(420px,.8fr);gap:18px}.selected-row td{background:#f2f7ff!important}.score-pill{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-weight:950;border:1px solid}.score-pill.critical,.score-gauge.critical{background:#fff0f0;color:#f21f2c;border-color:#ffc8cc}.score-pill.high,.score-gauge.high{background:#fff5ea;color:#f26a00;border-color:#ffd8b8}.score-pill.medium,.score-gauge.medium{background:#fff9e5;color:#d28b00;border-color:#ffe7a4}.score-pill.low,.score-gauge.low{background:#eafbf2;color:#0f9a5d;border-color:#b8efd4}.step-count{background:#eef6ff;color:#0b5cff;border:1px solid #cfe3ff;border-radius:999px;padding:7px 10px;font-weight:900;font-size:12px}.detail-head{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:14px}.detail-head h3{margin:0 0 5px}.detail-head p{margin:0;color:var(--muted);font-weight:800}.score-gauge{width:82px;height:82px;border-radius:24px;border:1px solid;display:grid;place-items:center}.score-gauge strong{font-size:30px;line-height:1}.score-gauge span{font-size:12px;font-weight:900}.detail-list{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px}.detail-list div{background:#f8fbff;border:1px solid var(--line);border-radius:12px;padding:12px}.detail-list span{display:block;color:#64748b;font-size:12px;font-weight:800;margin-bottom:5px}.detail-list strong{color:#0b2b57}.timeline{display:grid;gap:12px;margin-bottom:14px}.timeline-item{display:grid;grid-template-columns:40px 1fr;gap:12px}.timeline-number{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#0b5cff;color:#fff;font-weight:950;box-shadow:0 8px 18px rgba(11,92,255,.22)}.timeline-body{border:1px solid var(--line);background:#fff;border-radius:14px;padding:12px}.timeline-title{display:flex;justify-content:space-between;gap:10px}.timeline-title span{font-weight:950;color:#0b5cff}.timeline-body small{display:block;color:#0b5cff;font-weight:900;margin:4px 0}.timeline-body p{margin:0 0 6px;color:#415a78;line-height:1.45}.timeline-body em{font-size:12px;color:#64748b;font-style:normal;font-weight:800}.ai-box,.recommendation-box,.director-box{border-radius:14px;padding:14px;margin-top:12px}.ai-box{background:#eff6ff;border:1px solid #cfe3ff}.recommendation-box{background:#fff7ed;border:1px solid #fed7aa}.director-box{background:#f0fdf4;border:1px solid #bbf7d0}.ai-box p,.recommendation-box p,.director-box p{margin:6px 0 0;color:#344961;line-height:1.5}.empty{padding:18px;color:#64748b;font-weight:800}@media(max-width:1050px){.main-grid{grid-template-columns:1fr}.detail-list{grid-template-columns:1fr}.flow-steps i{display:none}}
  `]
})
export class CorrelationComponent implements OnInit {
  summary?: CorrelationSummary;
  chains: CorrelationChain[] = [];
  selected?: CorrelationChain;
  refreshing = false;

  constructor(private api: ApiService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.refreshing = true;
    this.api.get<CorrelationSummary>('/correlation/chains', { t: Date.now() }).subscribe({
      next: data => { this.summary = data; this.chains = data.chains || []; this.selected = this.chains[0]; this.refreshing = false; },
      error: () => { this.refreshing = false; }
    });
  }

  generateDemo(): void {
    this.api.post<CorrelationSummary>('/correlation/demo-chain', {}).subscribe(data => {
      this.summary = data;
      this.chains = data.chains || [];
      this.selected = this.chains[0];
    });
  }

  scoreClass(score: number): string {
    if (score >= 85) return 'critical';
    if (score >= 65) return 'high';
    if (score >= 40) return 'medium';
    return 'low';
  }

  levelClass(level: string): string {
    const normalized = (level || '').toLowerCase();
    if (normalized.includes('cr')) return 'CRITICAL';
    if (normalized.includes('alto')) return 'HIGH';
    if (normalized.includes('medio')) return 'MEDIUM';
    return 'LOW';
  }

  formatDate(value?: string): string {
    if (!value) return '-';
    return new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
  }
}
