import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

interface EventRow {
  date: string;
  type: string;
  desc: string;
  origin: string;
  device: string;
  risk: string;
  riskCls: string;
  status: string;
  statusCls: string;
}

interface SecurityEventApi {
  timestamp?: string;
  eventType?: string;
  description?: string;
  source?: string;
  username?: string;
  severity?: string;
  status?: string;
  riskScore?: number;
  asset?: { code?: string; name?: string };
}

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="page">
    <div class="page-title">
      <div>
        <h1>Eventos de Seguridad</h1>
        <p>Registro de eventos y envío inmediato de alertas preventivas al Administrador TI</p>
      </div>
      <button class="btn" (click)="newEventVisible=!newEventVisible">＋ Nuevo evento</button>
    </div>

    <div class="filters">
      <div class="filter-field"><label>Buscar evento</label><input class="input" placeholder="Buscar por descripción, IP, usuario..." [(ngModel)]="keyword"></div>
      <div class="filter-field"><label>Fecha desde</label><input class="input" type="date" [(ngModel)]="fromDate"></div>
      <div class="filter-field"><label>Fecha hasta</label><input class="input" type="date" [(ngModel)]="toDate"></div>
      <div class="filter-field"><label>Nivel de Riesgo</label><select [(ngModel)]="risk"><option value="">Todos</option><option>Crítico</option><option>Alto</option><option>Medio</option><option>Bajo</option><option>Informativo</option></select></div>
      <div class="filter-field"><label>Tipo de Evento</label><select [(ngModel)]="type"><option value="">Todos</option><option>NETWORK</option><option>FILE</option><option>AUTH</option><option>WEB</option><option>SYSTEM</option></select></div>
      <button class="btn outline" (click)="applyFilters()">▽ Aplicar filtros</button>
      <button class="btn outline" (click)="clearFilters()">Limpiar</button>
    </div>

    <div *ngIf="filterMessage" class="notice" style="margin-top:12px"><span>✓</span><span>{{ filterMessage }}</span></div>

    <div class="card" *ngIf="newEventVisible">
      <h3>Registrar evento simulado</h3>
      <p class="subtle" style="margin-top:-6px">Al guardar el evento, si activas Enviar automáticamente, el sistema enviará la alerta por el canal indicado.</p>

      <div class="grid cols-3" style="margin-bottom:12px">
        <button class="btn outline" (click)="template('exfil')">Caso exfiltración</button>
        <button class="btn outline" (click)="template('brute')">Caso fuerza bruta</button>
        <button class="btn outline" (click)="template('malware')">Caso script malicioso</button>
      </div>

      <div class="event-form-grid">
        <div class="form-field">
          <label>Tipo de evento</label>
          <select [(ngModel)]="form.eventType">
            <option>NETWORK</option><option>AUTH</option><option>WEB</option><option>FILE</option><option>SYSTEM</option>
          </select>
          <small class="field-help">{{ eventTypeHelp() }}</small>
        </div>
        <div class="form-field">
          <label>Severidad</label>
          <select [(ngModel)]="form.severity">
            <option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option>
          </select>
          <small class="field-help">{{ severityHelp() }}</small>
        </div>
        <div class="form-field">
          <label>Origen</label>
          <input class="input" [(ngModel)]="form.origin" placeholder="Ej.: Firewall perimetral">
          <small class="field-help">De dónde viene la alerta: firewall, login, servidor, intranet o antivirus.</small>
        </div>
        <div class="form-field">
          <label>Usuario relacionado</label>
          <input class="input" [(ngModel)]="form.user" placeholder="Ej.: coordinador.academico">
          <small class="field-help">Cuenta afectada o investigada. Para pruebas puedes usar usuario.demo o usuario.interno.</small>
        </div>
        <div class="form-field">
          <label>Activo afectado</label>
          <select [(ngModel)]="form.assetCode">
            <option value="FW-EDGE-01">FW-EDGE-01 - Firewall perimetral</option>
            <option value="SRV-ACA-01">SRV-ACA-01 - Servidor académico</option>
            <option value="WEB-INTRA-01">WEB-INTRA-01 - Portal intranet escolar</option>
          </select>
          <small class="field-help">{{ assetHelp() }}</small>
        </div>
        <div class="form-field">
          <label>Puntaje de riesgo</label>
          <input class="input" [(ngModel)]="form.risk" type="number" min="0" max="100" placeholder="Puntaje de riesgo 0-100">
          <small class="field-help">{{ riskHelp() }}</small>
        </div>
      </div>

      <div class="form-field full-field">
        <label>Descripción del evento</label>
        <textarea [(ngModel)]="form.description" class="input" placeholder="Describe qué ocurrió y por qué es sospechoso"></textarea>
        <small class="field-help">Ejemplo: transferencia inusual, varios intentos fallidos, lectura masiva de archivos o ejecución de script sospechoso.</small>
      </div>

      <div class="notify-box">
        <div class="notify-head">
          <div>
            <h3>Notificación preventiva inmediata</h3>
            <p>El mensaje se enviará al guardar si la casilla está activada, sin importar la severidad.</p>
          </div>
          <label class="toggle-line"><input type="checkbox" [(ngModel)]="form.notifyOnSave"> Enviar automáticamente</label>
        </div>
        <div class="grid cols-3">
          <div class="form-field compact">
            <label>Nombre del destinatario</label>
            <input class="input" [(ngModel)]="form.notificationRecipientName" placeholder="Ej.: Joao Adriano Bernabe Hidalgo">
            <small class="field-help">Nombre que aparecerá en Chat de Alertas.</small>
          </div>
          <div class="form-field compact">
            <label>Canal de alerta</label>
            <select [(ngModel)]="form.notificationChannel" (ngModelChange)="setDefaultRecipient()">
              <option value="WHATSAPP">WhatsApp</option>
              <option value="EMAIL">Correo</option>
              <option value="SMS">SMS</option>
              <option value="INTERNAL">Interna</option>
            </select>
            <small class="field-help">{{ channelHelp() }}</small>
          </div>
          <div class="form-field compact">
            <label>Destinatario</label>
            <input class="input" [(ngModel)]="form.notificationRecipient" [placeholder]="placeholder()">
            <small class="field-help">{{ recipientHelp() }}</small>
          </div>
        </div>
        <div class="notice" style="margin-top:12px">
          <span>ℹ</span>
          <span>WhatsApp usa <b>whatsapp:+51...</b>, SMS usa <b>+51...</b> y correo usa una dirección email. El envío queda registrado en Notificaciones y Chat de Alertas.</span>
        </div>
      </div>

      <div class="filter-actions" style="margin-top:12px">
        <button class="btn" (click)="addEvent()" [disabled]="saving">{{ saving ? 'Guardando...' : 'Guardar evento y evaluar alerta' }}</button>
        <span class="subtle">No se usan datos reales del colegio.</span>
      </div>
      <div *ngIf="saveMessage" class="notice" style="margin-top:12px" [ngClass]="saveOk ? 'ok-notice' : 'bad-notice'">
        <span>{{ saveOk ? '✓' : '!' }}</span>
        <span>{{ saveMessage }}</span>
      </div>
    </div>

    <div class="table-card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Fecha / Hora</th><th>Tipo de Evento</th><th>Descripción</th><th>Origen</th><th>Dispositivo / Usuario</th><th>Nivel de Riesgo</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            <tr *ngFor="let e of filtered()"><td>{{e.date}}</td><td><strong>{{e.type}}</strong></td><td>{{e.desc}}</td><td>{{e.origin}}</td><td>{{e.device}}</td><td><span class="badge" [ngClass]="e.riskCls">{{e.risk}}</span></td><td><span class="badge" [ngClass]="e.statusCls">{{e.status}}</span></td><td><button class="btn icon">◉</button></td></tr>
          </tbody>
        </table>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><span class="subtle">Mostrando 1 a {{filtered().length}} eventos</span><div class="pagination"><span class="page-dot">‹</span><span class="page-dot active">1</span><span class="page-dot">2</span><span class="page-dot">3</span><span class="page-dot">›</span></div></div>
    </div>
  </div>`,
  styles: [`
    .event-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.form-field{display:flex;flex-direction:column;gap:6px}.form-field label{font-size:12px;font-weight:900;color:#10294c}.form-field select,.form-field input,.form-field textarea{width:100%}.field-help{display:block;min-height:34px;border-left:3px solid #1d7cff;background:#f4f8ff;color:#34506f;border-radius:8px;padding:7px 9px;font-size:12px;line-height:1.35}.full-field{margin-top:12px}.full-field textarea{min-height:84px}.form-field.compact .field-help{min-height:auto}.notify-box{margin-top:14px;border:1px solid #dce8fb;background:#f8fbff;border-radius:14px;padding:15px}.notify-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}.notify-head h3{margin:0 0 4px}.notify-head p{margin:0;color:var(--muted);font-size:13px}.toggle-line{display:flex;align-items:center;gap:8px;font-weight:850;color:#10294c;background:#fff;border:1px solid var(--line);padding:10px 12px;border-radius:12px;white-space:nowrap}.ok-notice{border-color:#b8eed1;background:#f1fff7}.bad-notice{border-color:#ffc8c8;background:#fff5f5}@media(max-width:760px){.event-form-grid{grid-template-columns:1fr}.notify-head{display:grid}.toggle-line{white-space:normal}.notify-box .cols-3{grid-template-columns:1fr!important}.notify-box .filter-field,.notify-box .form-field{grid-column:auto!important}}
  `]
})
export class EventsComponent implements OnInit {
  keyword = '';
  fromDate = '';
  toDate = '';
  risk = '';
  type = '';
  newEventVisible = false;
  saving = false;
  saveMessage = '';
  saveOk = true;
  filterMessage = '';

  form = {
    eventType: 'NETWORK',
    severity: 'HIGH',
    origin: 'Firewall perimetral',
    user: 'usuario.demo',
    assetCode: 'FW-EDGE-01',
    risk: 92,
    description: 'Transferencia inusual de archivo grande hacia servicio externo no autorizado.',
    notifyOnSave: true,
    notificationChannel: 'WHATSAPP',
    notificationRecipient: 'whatsapp:+51998365520',
    notificationRecipientName: 'Joao Adriano Bernabe Hidalgo'
  };

  events: EventRow[] = [
    {date:'07/05/2025 10:24:15',type:'Intento de Intrusión',desc:'Múltiples intentos de inicio de sesión',origin:'192.168.1.45',device:'PC-ADM-01 / admin',risk:'Crítico',riskCls:'critico',status:'Detectado',statusCls:'detectado'},
    {date:'07/05/2025 10:21:07',type:'Ejecución de Script Malicioso',desc:'Ejecución de script en powershell',origin:'192.168.1.88',device:'SRV-FILES-02 / sistema',risk:'Crítico',riskCls:'critico',status:'Detectado',statusCls:'detectado'},
    {date:'07/05/2025 10:18:42',type:'Acceso a Recurso Confidencial',desc:'Acceso no autorizado a archivo',origin:'192.168.1.77',device:'LAP-DIR-03 / docente.jm',risk:'Alto',riskCls:'alto',status:'Detectado',statusCls:'detectado'},
    {date:'07/05/2025 10:16:54',type:'Acceso a Datos Sensibles',desc:'Acceso a base de datos de estudiantes',origin:'192.168.1.22',device:'PC-SEC-01 / secretaria',risk:'Alto',riskCls:'alto',status:'En análisis',statusCls:'analisis'}
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(useBackendFilters = false): void {
    const params = useBackendFilters ? this.backendFilterParams() : undefined;
    this.api.get<SecurityEventApi[]>('/events', params).subscribe({
      next: data => {
        if (data && data.length) {
          this.events = data.slice(0, 40).map(e => this.mapApiEvent(e));
        }
      },
      error: () => {}
    });
  }

  filtered(): EventRow[] {
    const k = this.keyword.toLowerCase().trim();
    return this.events.filter(e =>
      (!k || Object.values(e).join(' ').toLowerCase().includes(k)) &&
      (!this.risk || e.risk === this.risk) &&
      (!this.type || e.type === this.type) &&
      this.matchesDate(e.date)
    );
  }

  applyFilters(): void {
    this.loadEvents(true);
    this.filterMessage = 'Filtros aplicados correctamente. Se muestran los eventos que coinciden con la búsqueda, fechas, riesgo y tipo.';
  }

  clearFilters(): void {
    this.keyword = '';
    this.fromDate = '';
    this.toDate = '';
    this.risk = '';
    this.type = '';
    this.filterMessage = 'Filtros limpiados correctamente.';
    this.loadEvents();
  }

  private matchesDate(dateLabel: string): boolean {
    if (!this.fromDate && !this.toDate) return true;
    const d = this.parseEsDate(dateLabel);
    if (!d) return true;
    const from = this.fromDate ? new Date(`${this.fromDate}T00:00:00`) : null;
    const to = this.toDate ? new Date(`${this.toDate}T23:59:59`) : null;
    return (!from || d >= from) && (!to || d <= to);
  }

  private parseEsDate(value: string): Date | null {
    const m = value.match(/(\d{2})\/(\d{2})\/(\d{4}).*(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]));
  }

  private backendFilterParams(): Record<string, any> {
    const severityMap: Record<string, string> = { 'Crítico': 'CRITICAL', 'Alto': 'HIGH', 'Medio': 'MEDIUM', 'Bajo': 'LOW' };
    return {
      keyword: this.keyword,
      eventType: this.type,
      severity: severityMap[this.risk] || '',
      fromDate: this.fromDate ? `${this.fromDate}T00:00:00` : '',
      toDate: this.toDate ? `${this.toDate}T23:59:59` : ''
    };
  }

  eventTypeHelp(): string {
    const help: Record<string, string> = {
      NETWORK: 'NETWORK = tráfico de red, firewall, conexión externa o posible salida de datos.',
      AUTH: 'AUTH = autenticación: login, intentos fallidos, credenciales o acceso sospechoso.',
      WEB: 'WEB = actividad en portal, intranet, formularios, sesiones o ataques al sitio web.',
      FILE: 'FILE = lectura, descarga, copia o movimiento de archivos sensibles.',
      SYSTEM: 'SYSTEM = servidor, equipo, antivirus, script o comportamiento interno del sistema.'
    };
    return help[this.form.eventType] || 'Selecciona el tipo que mejor represente el evento detectado.';
  }

  severityHelp(): string {
    const help: Record<string, string> = {
      CRITICAL: 'CRITICAL = riesgo urgente. Debe generar alerta y seguimiento inmediato.',
      HIGH: 'HIGH = riesgo alto. Se recomienda notificar al Administrador TI.',
      MEDIUM: 'MEDIUM = riesgo moderado. Se registra para análisis.',
      LOW: 'LOW = evento bajo o informativo. Normalmente no requiere alerta inmediata.'
    };
    return help[this.form.severity] || 'Define la gravedad del evento.';
  }

  assetHelp(): string {
    const help: Record<string, string> = {
      'FW-EDGE-01': 'Firewall perimetral: controla conexiones externas y posibles salidas no autorizadas.',
      'SRV-ACA-01': 'Servidor académico: contiene reportes, archivos y datos sensibles de estudiantes.',
      'WEB-INTRA-01': 'Portal intranet escolar: acceso web usado por usuarios internos del colegio.'
    };
    return help[this.form.assetCode] || 'Activo institucional afectado por el evento.';
  }

  riskHelp(): string {
    const score = Number(this.form.risk || 0);
    if (score >= 91) return '91-100 = crítico. Posible filtración o ataque en curso.';
    if (score >= 70) return '70-90 = alto. Requiere revisión del Administrador TI.';
    if (score >= 40) return '40-69 = medio. Se registra para seguimiento.';
    return '0-39 = bajo. Evento informativo o de baja prioridad.';
  }

  channelHelp(): string {
    const help: Record<string, string> = {
      WHATSAPP: 'WhatsApp envía alerta al sandbox/número configurado.',
      EMAIL: 'Correo envía la alerta por Gmail SMTP.',
      SMS: 'SMS envía un mensaje corto con Twilio.',
      INTERNAL: 'Interna solo registra la alerta dentro del sistema.'
    };
    return help[this.form.notificationChannel] || 'Canal por donde se notificará la alerta.';
  }

  recipientHelp(): string {
    if (this.form.notificationChannel === 'WHATSAPP') return 'Formato: whatsapp:+51XXXXXXXXX.';
    if (this.form.notificationChannel === 'SMS') return 'Formato: +51XXXXXXXXX. En Twilio Trial debe estar verificado.';
    if (this.form.notificationChannel === 'EMAIL') return 'Formato: correo@dominio.com. No requiere verificación previa.';
    return 'Usa un identificador interno del sistema.';
  }

  template(t: string): void {
    if (t === 'exfil') {
      this.form = { ...this.form, eventType:'NETWORK', severity:'CRITICAL', origin:'Firewall perimetral', user:'secretaria', assetCode:'SRV-ACA-01', risk:98, description:'Transferencia inusual de datos sensibles hacia servicio web externo no autorizado. Técnica asociada T1567.', notifyOnSave:true, notificationChannel:'WHATSAPP' };
    }
    if (t === 'brute') {
      this.form = { ...this.form, eventType:'AUTH', severity:'CRITICAL', origin:'Panel de Login', user:'admin', assetCode:'WEB-INTRA-01', risk:96, description:'Múltiples intentos fallidos de inicio de sesión contra una cuenta administrativa. Técnica T1110.', notifyOnSave:true, notificationChannel:'WHATSAPP' };
    }
    if (t === 'malware') {
      this.form = { ...this.form, eventType:'SYSTEM', severity:'HIGH', origin:'Servidor de archivos', user:'sistema', assetCode:'FW-EDGE-01', risk:90, description:'Ejecución de script sospechoso en PowerShell detectada durante revisión de logs.', notifyOnSave:true, notificationChannel:'WHATSAPP' };
    }
    this.setDefaultRecipient(false);
  }

  addEvent(): void {
    this.saving = true;
    this.saveMessage = '';
    const payload = {
      eventType: this.form.eventType,
      description: this.form.description,
      severity: this.form.severity,
      source: this.form.origin,
      username: this.form.user,
      assetCode: this.form.assetCode,
      riskScore: this.form.risk,
      rawPayload: JSON.stringify({ riskScore: this.form.risk, origenFormulario: 'Eventos de Seguridad' }),
      notifyOnSave: this.form.notifyOnSave,
      notificationChannel: this.form.notificationChannel,
      notificationRecipient: this.form.notificationRecipient,
      notificationRecipientName: this.form.notificationRecipientName
    };
    this.api.post<SecurityEventApi>('/events', payload).subscribe({
      next: ev => {
        this.events.unshift(this.mapApiEvent(ev));
        this.saving = false;
        this.saveOk = true;
        this.saveMessage = this.form.notifyOnSave
          ? 'Evento guardado. Si el canal está configurado, la alerta fue enviada y queda en Notificaciones / Chat de Alertas.'
          : 'Evento guardado como pendiente porque Enviar automáticamente está desactivado.';
      },
      error: err => {
        this.events.unshift(this.localRow());
        this.saving = false;
        this.saveOk = false;
        this.saveMessage = 'No se pudo conectar al backend. Se agregó visualmente, pero revisa que el backend esté activo para enviar alertas reales.';
        console.error(err);
      }
    });
  }

  setDefaultRecipient(force = true): void {
    if (!force && this.form.notificationRecipient) return;
    if (this.form.notificationChannel === 'WHATSAPP') this.form.notificationRecipient = 'whatsapp:+51998365520';
    if (this.form.notificationChannel === 'SMS') this.form.notificationRecipient = '+51998365520';
    if (this.form.notificationChannel === 'EMAIL') this.form.notificationRecipient = 'admin@colegio.edu.pe';
    if (this.form.notificationChannel === 'INTERNAL') this.form.notificationRecipient = 'interno@plataforma.local';
  }

  placeholder(): string {
    if (this.form.notificationChannel === 'WHATSAPP') return 'whatsapp:+51999999999';
    if (this.form.notificationChannel === 'SMS') return '+51999999999';
    if (this.form.notificationChannel === 'EMAIL') return 'admin@colegio.edu.pe';
    return 'interno@plataforma.local';
  }

  private mapApiEvent(e: SecurityEventApi): EventRow {
    const severity = e.severity || 'MEDIUM';
    const asset = e.asset?.code ? `${e.asset.code} - ${e.asset.name || ''}` : 'Sin activo';
    return {
      date: this.formatDate(e.timestamp),
      type: e.eventType || 'EVENTO',
      desc: e.description || 'Sin descripción',
      origin: e.source || 'No especificado',
      device: `${asset} / ${e.username || 'usuario'}`,
      risk: this.riskLabel(severity),
      riskCls: this.riskClass(severity),
      status: this.statusLabel(e.status || 'SUSPICIOUS'),
      statusCls: this.statusClass(e.status || 'SUSPICIOUS')
    };
  }

  private localRow(): EventRow {
    return {
      date: this.formatDate(new Date().toISOString()),
      type: this.form.eventType,
      desc: this.form.description,
      origin: this.form.origin,
      device: `${this.form.assetCode} / ${this.form.user}`,
      risk: this.riskLabel(this.form.severity),
      riskCls: this.riskClass(this.form.severity),
      status: 'En análisis',
      statusCls: 'analisis'
    };
  }

  private riskLabel(severity: string): string {
    const map: Record<string,string> = { CRITICAL:'Crítico', HIGH:'Alto', MEDIUM:'Medio', LOW:'Bajo', INFO:'Informativo' };
    return map[severity] || severity;
  }

  private riskClass(severity: string): string {
    const map: Record<string,string> = { CRITICAL:'critico', HIGH:'alto', MEDIUM:'medio', LOW:'bajo', INFO:'info' };
    return map[severity] || 'info';
  }

  private statusLabel(status: string): string {
    const map: Record<string,string> = { PENDING:'Pendiente', SUSPICIOUS:'Detectado', RESOLVED:'Resuelto', FALSE_POSITIVE:'Falso positivo', NEW:'Nuevo' };
    return map[status] || status;
  }

  private statusClass(status: string): string {
    const map: Record<string,string> = { PENDING:'analisis', SUSPICIOUS:'detectado', RESOLVED:'cerrado', FALSE_POSITIVE:'info', NEW:'analisis' };
    return map[status] || 'analisis';
  }

  private formatDate(value?: string): string {
    const date = value ? new Date(value) : new Date();
    return new Intl.DateTimeFormat('es-PE', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }).format(date);
  }
}
