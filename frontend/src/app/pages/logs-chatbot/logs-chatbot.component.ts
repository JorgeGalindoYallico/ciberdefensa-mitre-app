import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

interface RawLog {
  id: number;
  sourceSystem?: string;
  hostName?: string;
  rawLine: string;
  normalizedMessage?: string;
  eventType?: string;
  username?: string;
  ipAddress?: string;
  severity: string;
  ingestedAt?: string;
  createdEvent?: any;
}

interface BotMessage {
  id: number;
  sender: 'BOT' | 'ADMIN_TI' | string;
  message: string;
  severity: string;
  channel?: string;
  createdAt?: string;
  event?: any;
  rawLog?: any;
}

@Component({
  selector: 'app-logs-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="page">
  <div class="page-title">
    <div>
      <h1>LOGS + Chatbot TI</h1>
      <p>Agente de monitoreo para sistema operativo, procesos y conexiones de red. Solo los eventos vinculados a posible exfiltración se almacenan en PostgreSQL y se muestran en el dashboard.</p>
    </div>
    <button class="btn" (click)="loadSample()">Cargar LOGS de ejemplo</button>
  </div>

  <div class="grid cols-4">
    <div class="kpi"><div class="kpi-icon bg-blue">☷</div><div><div class="label">LOGS procesados</div><div class="value">{{ lastResult?.processed || logs.length }}</div><div class="trend neutral">Seguimiento del colegio</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-critical">!</div><div><div class="label">Críticos</div><div class="value">{{ lastResult?.critical || countSeverity('CRITICAL') }}</div><div class="trend up">Posible filtración</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-high">↗</div><div><div class="label">Altos</div><div class="value">{{ lastResult?.high || countSeverity('HIGH') }}</div><div class="trend up">Requiere revisión</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-purple">🤖</div><div><div class="label">Mensajes Bot</div><div class="value">{{ messages.length }}</div><div class="trend good">Administrador TI</div></div></div>
  </div>

  <div class="card agent-card">
    <div class="agent-header">
      <div class="agent-icon">🛡</div>
      <div>
        <h3>Agente de monitoreo incorporado</h3>
        <p>Recopila eventos del sistema operativo, procesos y conexiones de red del colegio. El backend Spring Boot recibe los LOGS, ejecuta el motor de reglas con MITRE ATT&amp;CK y almacena únicamente los eventos relacionados con posible exfiltración de datos.</p>
      </div>
    </div>
    <div class="agent-pipeline">
      <span>SO / procesos / red</span><b>→</b><span>Spring Boot</span><b>→</b><span>Reglas + MITRE</span><b>→</b><span>PostgreSQL</span><b>→</b><span>Dashboard Angular</span>
    </div>
  </div>

  <div class="grid cols-2">
    <div class="card">
      <h3>Ingreso de LOGS del colegio</h3>
      <p class="subtle">Pega aquí registros del firewall, servidor académico, intranet, sistema de notas o autenticación. Solo las líneas relacionadas a exfiltración, credenciales, recolección de archivos, procesos sospechosos o conexiones externas se convierten en eventos almacenados.</p>
      <div class="grid cols-3 mini-form">
        <div class="filter-field"><label>Sistema fuente</label><input class="input" [(ngModel)]="sourceSystem" placeholder="Firewall / Servidor / Intranet"></div>
        <div class="filter-field"><label>Host o equipo</label><input class="input" [(ngModel)]="hostName" placeholder="FW-EDGE-01"></div>
        <div class="filter-field"><label>Activo asociado</label><select [(ngModel)]="assetCode"><option value="">Sin activo</option><option>SRV-ACA-01</option><option>FW-EDGE-01</option><option>WEB-INTRA-01</option></select></div>
      </div>
      <textarea class="input log-box" [(ngModel)]="logContent" placeholder="Ejemplo: 2026-06-29 FW-EDGE-01 src=192.168.1.88 user=admin transferencias inusuales hacia servicio externo..."></textarea>
      <div class="actions-row">
        <button class="btn" (click)="ingestLogs()">Procesar y clasificar LOGS</button>
        <button class="btn outline" (click)="logContent=''">Limpiar</button>
      </div>
      <div *ngIf="lastResult" class="notice result-note">
        <span>✓</span>
        <span>{{ lastResult.message }}</span>
      </div>
    </div>

    <div class="card">
      <h3>Flujo implementado</h3>
      <div class="flow-steps">
        <div><b>1</b><span>Agente de monitoreo</span><small>Sistema operativo, procesos y conexiones de red</small></div>
        <i>→</i>
        <div><b>2</b><span>Filtro preventivo</span><small>Solo eventos relacionados con exfiltración continúan</small></div>
        <i>→</i>
        <div><b>3</b><span>Motor de análisis</span><small>Reglas + MITRE ATT&amp;CK en Spring Boot</small></div>
        <i>→</i>
        <div><b>4</b><span>Dashboard + alerta</span><small>PostgreSQL, Angular y notificación al Administrador TI</small></div>
      </div>
      <div class="notice" style="margin-top:14px">
        <span>ℹ</span>
        <span>Los LOGS informativos no relacionados con exfiltración se descartan; los eventos HIGH o CRITICAL generan alerta y notificación automática.</span>
      </div>
    </div>
  </div>

  <div class="grid cols-2">
    <div class="table-card">
      <h3 style="margin:4px 0 12px">LOGS almacenados y clasificados</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Fecha</th><th>Fuente</th><th>Host</th><th>IP</th><th>Usuario</th><th>Tipo</th><th>Severidad</th><th>Evento exfiltración clasificado</th></tr></thead>
          <tbody>
            <tr *ngFor="let log of logs">
              <td>{{ formatDate(log.ingestedAt) }}</td>
              <td>{{ log.sourceSystem || '-' }}</td>
              <td>{{ log.hostName || '-' }}</td>
              <td>{{ log.ipAddress || '-' }}</td>
              <td>{{ log.username || '-' }}</td>
              <td>{{ log.eventType || '-' }}</td>
              <td><span class="badge" [ngClass]="log.severity">{{ severityLabel(log.severity) }}</span></td>
              <td>{{ log.normalizedMessage }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="logs.length===0" class="empty">Todavía no hay LOGS de exfiltración almacenados.</div>
    </div>

    <div class="card chatbot-card">
      <h3>Chatbot del Administrador TI</h3>
      <div class="chat-window">
        <div *ngFor="let m of messages" class="chat-msg" [class.admin]="m.sender==='ADMIN_TI'">
          <div class="bubble">
            <strong>{{ m.sender === 'ADMIN_TI' ? 'Administrador TI' : 'Bot de Ciberdefensa' }}</strong>
            <p>{{ m.message }}</p>
            <small>{{ formatDate(m.createdAt) }} · {{ severityLabel(m.severity) }}</small>
          </div>
        </div>
        <div *ngIf="messages.length===0" class="empty">El chatbot mostrará alertas generadas desde los LOGS críticos o altos.</div>
      </div>
      <div class="chat-input">
        <input class="input" [(ngModel)]="question" placeholder="Pregunta: ¿qué eventos críticos hay? ¿qué LOGS se procesaron?">
        <button class="btn" (click)="askBot()">Enviar</button>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    .agent-card{border-color:#bfd4ff;background:linear-gradient(135deg,#fff,#f4f8ff)}.agent-header{display:flex;gap:14px;align-items:flex-start}.agent-icon{width:54px;height:54px;border-radius:16px;background:#eaf1ff;color:var(--blue);display:grid;place-items:center;font-size:26px}.agent-header h3{margin:0 0 6px}.agent-header p{margin:0;color:#415a78;line-height:1.5}.agent-pipeline{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px}.agent-pipeline span{background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px 12px;font-weight:850;font-size:12px}.agent-pipeline b{color:var(--blue)}.mini-form{grid-template-columns:repeat(3,minmax(0,1fr));margin:14px 0}.log-box{min-height:210px;font-family:Consolas,monospace;font-size:13px;line-height:1.45}.actions-row{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}.result-note{margin-top:14px}.flow-steps{display:grid;gap:12px}.flow-steps div{border:1px solid var(--line);background:#fbfdff;border-radius:12px;padding:12px;display:grid;gap:4px}.flow-steps b{width:28px;height:28px;background:var(--blue);color:#fff;border-radius:50%;display:grid;place-items:center}.flow-steps span{font-weight:900}.flow-steps small{color:var(--muted);font-weight:650}.flow-steps i{text-align:center;color:var(--blue);font-style:normal;font-size:18px;font-weight:900}.chatbot-card{display:flex;flex-direction:column;min-height:560px}.chat-window{height:420px;overflow:auto;border:1px solid var(--line);background:#f8fbff;border-radius:12px;padding:14px;display:flex;flex-direction:column-reverse;gap:12px}.chat-msg{display:flex}.chat-msg.admin{justify-content:flex-end}.bubble{max-width:84%;background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px;box-shadow:0 8px 18px rgba(15,35,70,.05)}.chat-msg.admin .bubble{background:#eaf3ff;border-color:#cbe0ff}.bubble strong{display:block;margin-bottom:6px}.bubble p{white-space:pre-line;margin:0 0 8px;line-height:1.45;color:#304762}.bubble small{color:var(--muted);font-weight:800}.chat-input{display:grid;grid-template-columns:1fr auto;gap:10px;margin-top:12px}@media(max-width:900px){.mini-form{grid-template-columns:1fr}.chat-input{grid-template-columns:1fr}.bubble{max-width:100%}}
  `]
})
export class LogsChatbotComponent implements OnInit {
  sourceSystem = 'Firewall perimetral';
  hostName = 'FW-EDGE-01';
  assetCode = 'FW-EDGE-01';
  logContent = '';
  question = '';
  logs: RawLog[] = [];
  messages: BotMessage[] = [];
  lastResult?: any;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadLogs();
    this.loadMessages();
  }

  loadLogs(): void {
    this.api.get<RawLog[]>('/logs').subscribe({ next: data => this.logs = data || [], error: () => this.logs = [] });
  }

  loadMessages(): void {
    this.api.get<BotMessage[]>('/chatbot/messages').subscribe({ next: data => this.messages = data || [], error: () => this.messages = [] });
  }

  loadSample(): void {
    this.api.get<{sample: string}>('/logs/sample').subscribe({
      next: data => this.logContent = data.sample,
      error: () => this.logContent = '2026-06-29 22:15:04 AGENT-NET FW-EDGE-01 src=192.168.1.88 user=admin@colegio.edu.pe transferencia inusual hacia drive externo bytes_out=850000000\n2026-06-29 22:16:12 AGENT-OS WEB-INTRA-01 ip=190.12.44.8 user=director@colegio.edu.pe failed login credenciales incorrectas\n2026-06-29 22:17:30 AGENT-PROCESS SRV-ACA-01 user=usuario.demo powershell proceso sospechoso comprime base_datos_estudiantes.zip\n2026-06-29 22:18:50 AGENT-SYSTEM SRV-ACA-01 servicio backup ejecutado correctamente'
    });
  }

  ingestLogs(): void {
    const body = { sourceSystem: this.sourceSystem, hostName: this.hostName, assetCode: this.assetCode, logContent: this.logContent };
    this.api.post<any>('/logs/ingest', body).subscribe({
      next: res => { this.lastResult = res; this.loadLogs(); this.loadMessages(); },
      error: err => alert(err?.error?.message || 'No se pudieron procesar los LOGS')
    });
  }

  askBot(): void {
    if (!this.question.trim()) return;
    const message = this.question;
    this.question = '';
    this.api.post<BotMessage>('/chatbot/ask', { message }).subscribe({
      next: () => this.loadMessages(),
      error: () => alert('No se pudo consultar el chatbot')
    });
  }

  countSeverity(severity: string): number { return this.logs.filter(l => l.severity === severity).length; }

  formatDate(value?: string): string {
    if (!value) return 'Sin fecha';
    return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  }

  severityLabel(value: string): string {
    const map: Record<string, string> = { CRITICAL: 'Crítico', HIGH: 'Alto', MEDIUM: 'Medio', LOW: 'Bajo' };
    return map[value] || value;
  }
}
