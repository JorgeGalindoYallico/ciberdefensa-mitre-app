import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

interface NotificationItem {
  id: number;
  recipientName?: string;
  recipient: string;
  channel: 'EMAIL' | 'INTERNAL' | 'WHATSAPP' | 'SMS' | string;
  subject: string;
  message: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string;
  status: 'PENDING' | 'SENT' | 'READ' | 'FAILED' | string;
  createdAt?: string;
  sentAt?: string;
  alert?: any;
  event?: any;
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<div class="page">
  <div class="page-title">
    <div>
      <h1>Notificaciones de Alerta</h1>
      <p>Historial y auditoría de las alertas enviadas automáticamente desde Eventos de Seguridad</p>
    </div>
  </div>

  <div class="grid cols-4">
    <div class="kpi"><div class="kpi-icon bg-blue">✉</div><div><div class="label">Total mensajes</div><div class="value">{{ notifications.length }}</div><div class="trend neutral">Alertas notificadas</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-critical">!</div><div><div class="label">Críticas</div><div class="value">{{ countBySeverity('CRITICAL') }}</div><div class="trend up">Posible filtración</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-high">↗</div><div><div class="label">Enviadas</div><div class="value">{{ countDelivered() }}</div><div class="trend good">Correo / WhatsApp / SMS</div></div></div>
    <div class="kpi"><div class="kpi-icon bg-medium">◷</div><div><div class="label">Fallidas</div><div class="value">{{ countByStatus('FAILED') }}</div><div class="trend neutral">Revisar credenciales</div></div></div>
  </div>

  <div class="info-banner">
    <div class="info-icon">i</div>
    <div>
      <strong>Esta ventana ya no se usa para enviar manualmente.</strong>
      <span>Sirve como historial, auditoría y trazabilidad de las alertas enviadas automáticamente desde Eventos de Seguridad.</span>
    </div>
  </div>

  <div class="grid cols-2 audit-top">
    <div class="card">
      <h3>Flujo de notificación automática</h3>
      <div class="flow-notify">
        <div><strong>1</strong><span>Evento sospechoso</span></div>
        <i>→</i>
        <div><strong>2</strong><span>Alerta HIGH / CRITICAL</span></div>
        <i>→</i>
        <div><strong>3</strong><span>Mensaje automático</span></div>
        <i>→</i>
        <div><strong>4</strong><span>Acción preventiva</span></div>
      </div>
      <p class="flow-note">Las alertas se generan cuando el evento coincide con reglas de detección, severidad y posible riesgo de filtración de datos.</p>
    </div>

    <div class="card">
      <h3>Canales disponibles</h3>
      <div class="channel-grid">
        <div class="channel"><div class="channel-icon">✉</div><div><b>Correo</b><span>SMTP (Gmail/Outlook)</span><em>Soportado</em></div><small class="dot ok"></small></div>
        <div class="channel"><div class="channel-icon whatsapp">☘</div><div><b>WhatsApp</b><span>Twilio Sandbox / Business</span><em>Soportado</em></div><small class="dot ok"></small></div>
        <div class="channel"><div class="channel-icon">☷</div><div><b>SMS</b><span>Twilio Phone Number</span><em>Soportado</em></div><small class="dot ok"></small></div>
        <div class="channel"><div class="channel-icon">🔔</div><div><b>Notificación interna</b><span>Panel del sistema</span><em>Activo</em></div><small class="dot ok"></small></div>
      </div>
    </div>
  </div>

  <div class="grid audit-grid">
    <div class="table-card">
      <div class="section-title-row">
        <h3>Historial de notificaciones</h3>
        <button class="btn small outline" (click)="load()">↻ Actualizar</button>
      </div>
      <div class="audit-filters">
        <input class="input" type="date" [(ngModel)]="fromDate" title="Fecha desde">
        <select [(ngModel)]="channel"><option value="">Todos los canales</option><option>EMAIL</option><option>WHATSAPP</option><option>SMS</option><option>INTERNAL</option></select>
        <select [(ngModel)]="status"><option value="">Todos los estados</option><option>PENDING</option><option>SENT</option><option>READ</option><option>FAILED</option></select>
        <select [(ngModel)]="severity"><option value="">Todas las severidades</option><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option></select>
        <input class="input" placeholder="Buscar por evento, destinatario..." [(ngModel)]="keyword">
        <button class="btn small outline" (click)="clearFilters()">Limpiar</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Fecha / Hora</th><th>Canal</th><th>Destinatario</th><th>Severidad</th><th>Estado</th><th>Ver</th></tr></thead>
          <tbody>
            <tr *ngFor="let n of filtered(); trackBy: trackById" (click)="select(n)" [class.selected-row]="selected?.id===n.id">
              <td>{{ formatDate(n.createdAt || n.sentAt) }}</td>
              <td><span class="channel-pill">{{ channelIcon(n.channel) }} {{ channelLabel(n.channel) }}</span></td>
              <td>{{ cleanRecipient(n.recipient) }}</td>
              <td><span class="badge" [ngClass]="n.severity">{{ severityLabel(n.severity) }}</span></td>
              <td><span class="state" [ngClass]="statusClass(n.status)">{{ statusLabel(n.status) }}</span><small>{{ readSubtext(n.status) }}</small></td>
              <td><button class="btn small outline" (click)="$event.stopPropagation(); select(n)">👁</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="filtered().length===0" class="empty">No hay mensajes con los filtros seleccionados.</div>
      <div class="table-footer">Mostrando {{ filtered().length }} de {{ notifications.length }} resultados</div>
    </div>

    <div class="card detail-card">
      <div class="section-title-row">
        <h3>Detalle y trazabilidad</h3>
        <span *ngIf="selected" class="detail-status" [ngClass]="statusClass(selected.status)">{{ statusLabel(selected.status) }} {{ selected.status==='READ' ? '• Leído' : '' }}</span>
      </div>
      <ng-container *ngIf="selected; else noSelection">
        <div class="trace-list">
          <div><span>Evento de seguridad</span><strong>{{ selected.event?.description || selected.alert?.title || 'Alerta preventiva generada desde evento' }}</strong></div>
          <div><span>ID del evento</span><strong>{{ eventCode(selected) }}</strong></div>
          <div><span>Destinatario</span><strong>{{ selected.recipient }}</strong></div>
          <div><span>Canal</span><strong>{{ channelIcon(selected.channel) }} {{ channelLabel(selected.channel) }}</strong></div>
          <div><span>Severidad</span><strong [ngClass]="riskClass(selected.severity)">{{ severityLabel(selected.severity) }}</strong></div>
          <div><span>Estado de entrega</span><strong>{{ statusLabel(selected.status) }}</strong><small>{{ formatDate(selected.sentAt || selected.createdAt) }}</small></div>
          <div><span>Estado de lectura</span><strong>{{ selected.status === 'READ' ? 'Leído' : 'No confirmado' }}</strong><small>{{ selected.status === 'READ' ? formatDate(selected.sentAt || selected.createdAt) : 'Pendiente de confirmación' }}</small></div>
        </div>
        <div class="message-box">
          <span>Mensaje enviado</span>
          <p>{{ selected.message }}</p>
        </div>
        <div class="trace-actions">
          <button class="btn outline" (click)="markAs('READ')">Marcar como leído</button>
          <button class="btn" routerLink="/events">Ver en Eventos de Seguridad</button>
        </div>
      </ng-container>
      <ng-template #noSelection>
        <div class="empty">Selecciona una notificación del historial para ver su trazabilidad.</div>
      </ng-template>
    </div>
  </div>
</div>
  `,
  styles: [`
    .info-banner{display:flex;gap:12px;align-items:flex-start;border:1px solid #cfe0ff;background:#f4f8ff;border-radius:14px;padding:13px 16px;margin:18px 0;color:#14345e}.info-icon{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid #1672ff;color:#1672ff;font-weight:900}.info-banner strong{display:block;font-size:14px}.info-banner span{display:block;font-size:13px;color:#415a78;margin-top:2px}.audit-top{align-items:stretch}.flow-notify{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.flow-notify div{background:#f7faff;border:1px solid var(--line);border-radius:12px;padding:11px 12px;display:grid;gap:4px;min-width:140px}.flow-notify strong{width:24px;height:24px;background:var(--blue);color:#fff;border-radius:50%;display:grid;place-items:center;font-size:12px}.flow-notify span{font-weight:850;font-size:12px}.flow-notify i{font-style:normal;color:var(--blue);font-weight:900}.flow-note{color:#4c6280;font-size:13px;margin:16px 0 0;line-height:1.45}.channel-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.channel{position:relative;border:1px solid var(--line);background:#f9fbff;border-radius:12px;padding:12px 38px 12px 12px;display:flex;gap:10px;align-items:center}.channel-icon{width:34px;height:34px;border-radius:10px;background:#eef5ff;color:#0b67ff;display:grid;place-items:center;font-weight:900}.channel-icon.whatsapp{color:#08a85e}.channel b{font-size:14px;display:block}.channel span{font-size:12px;color:var(--muted);display:block}.channel em{font-style:normal;color:var(--green);font-size:12px;font-weight:900}.muted-channel em{color:var(--orange)}.dot{position:absolute;right:14px;top:18px;width:10px;height:10px;border-radius:50%}.dot.ok{background:#18b66a}.dot.warn{background:#f5a400}.audit-grid{grid-template-columns:minmax(0,1.45fr) minmax(330px,.9fr);align-items:start}.section-title-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.section-title-row h3{margin:0}.audit-filters{display:grid;grid-template-columns:160px 170px 170px 180px 1fr auto;gap:10px;margin-bottom:12px}.audit-filters input,.audit-filters select{min-height:40px}.selected-row td{background:#f1f6ff!important}.channel-pill{font-weight:800;color:#233b5c}.state{display:block;font-weight:900}.state.detectado,.detail-status.detectado,.state.cerrado,.detail-status.cerrado{color:#0aa35d}.state.analisis,.detail-status.analisis{color:#d78900}.state.CRITICAL,.detail-status.CRITICAL{color:#ef2b37}.table-card small{display:block;font-size:11px;color:#55708e;margin-top:2px}.table-footer{font-size:12px;color:#607690;margin-top:12px}.detail-card{position:sticky;top:94px}.detail-status{font-size:12px;font-weight:900;background:#eafaf1;border-radius:999px;padding:6px 10px}.trace-list{display:grid;gap:10px}.trace-list div{display:grid;grid-template-columns:145px 1fr;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)}.trace-list span,.message-box span{font-size:12px;color:#667b98;font-weight:900}.trace-list strong{font-size:13px;color:#1e3553}.trace-list small{display:block;color:#667b98;font-size:11px;margin-top:2px}.message-box{margin-top:14px}.message-box p{white-space:pre-line;background:#f7faff;border:1px solid var(--line);border-radius:12px;padding:14px;line-height:1.45;color:#31445f}.trace-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:14px}.risk-critical{color:#ef2b37}.risk-high{color:#f97316}.risk-medium{color:#d99700}.risk-low{color:#0aa35d}@media(max-width:980px){.audit-grid,.channel-grid,.audit-filters{grid-template-columns:1fr}.detail-card{position:static}.flow-notify{display:grid}.flow-notify i{display:none}.trace-list div{grid-template-columns:1fr}}
  `]
})
export class NotificationsComponent implements OnInit {
  keyword = '';
  channel = '';
  severity = '';
  status = '';
  fromDate = '';
  notifications: NotificationItem[] = [];
  selected?: NotificationItem;

  private demo: NotificationItem[] = [
    { id: 1, recipientName: 'Administrador TI', recipient: 'whatsapp:+51987654321', channel: 'WHATSAPP', severity: 'CRITICAL', status: 'READ', subject: 'ALERTA CRÍTICA: posible filtración de datos', message: 'ALERTA CRÍTICA: Intento de acceso con credenciales comprometidas.\nDetectado en el servidor SRV-DC01.\nPor favor, revise el panel para más detalles.', createdAt: new Date().toISOString(), sentAt: new Date().toISOString(), event: { id: 52813, description: 'Intento de acceso con credenciales comprometidas' } },
    { id: 2, recipientName: 'Administrador TI', recipient: 'admin@colegio.edu.pe', channel: 'EMAIL', severity: 'CRITICAL', status: 'SENT', subject: 'ALERTA CRÍTICA: transferencia inusual', message: 'Se detectó una transferencia inusual hacia un servicio externo no autorizado.\nTécnica MITRE: T1567 - Exfiltration Over Web Service.', createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(), sentAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(), event: { id: 52812, description: 'Transferencia inusual de archivo académico' } },
    { id: 3, recipientName: 'Administrador TI', recipient: '+51987654321', channel: 'SMS', severity: 'HIGH', status: 'SENT', subject: 'SMS alto: fuerza bruta', message: 'Riesgo alto: múltiples intentos fallidos desde una IP sospechosa. Revisar autenticación y bloquear temporalmente.', createdAt: new Date(Date.now() - 1000 * 60 * 34).toISOString(), sentAt: new Date(Date.now() - 1000 * 60 * 34).toISOString(), event: { id: 52811, description: 'Múltiples intentos fallidos' } },
    { id: 4, recipientName: 'Administrador TI', recipient: 'seguridad@colegio.edu.pe', channel: 'EMAIL', severity: 'HIGH', status: 'FAILED', subject: 'ALERTA: recolección masiva de archivos', message: 'No se entregó el correo. Revise credenciales SMTP o destinatario.', createdAt: new Date(Date.now() - 1000 * 60 * 54).toISOString(), event: { id: 52810, description: 'Lectura masiva de archivos' } },
    { id: 5, recipientName: 'Sistema', recipient: 'Panel del sistema', channel: 'INTERNAL', severity: 'MEDIUM', status: 'READ', subject: 'Notificación interna registrada', message: 'El evento fue registrado internamente para seguimiento del Administrador TI.', createdAt: new Date(Date.now() - 1000 * 60 * 74).toISOString(), sentAt: new Date(Date.now() - 1000 * 60 * 74).toISOString() }
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.get<NotificationItem[]>('/notifications').subscribe({
      next: data => {
        this.notifications = data && data.length ? data : this.demo;
        this.selected = this.notifications[0];
      },
      error: () => {
        this.notifications = this.demo;
        this.selected = this.notifications[0];
      }
    });
  }

  filtered(): NotificationItem[] {
    const k = this.keyword.toLowerCase();
    return this.notifications.filter(n => {
      const text = [n.subject, n.message, n.recipient, n.channel, n.severity, n.status, n.alert?.title, n.event?.description, n.event?.eventType].join(' ').toLowerCase();
      return (!k || text.includes(k)) &&
        (!this.channel || n.channel === this.channel) &&
        (!this.severity || n.severity === this.severity) &&
        (!this.status || n.status === this.status) &&
        (!this.fromDate || new Date(n.createdAt || n.sentAt || '').toISOString().slice(0, 10) >= this.fromDate);
    });
  }

  select(n: NotificationItem): void { this.selected = n; }
  trackById(_: number, n: NotificationItem): number { return n.id; }
  clearFilters(): void { this.keyword = ''; this.channel = ''; this.severity = ''; this.status = ''; this.fromDate = ''; }
  countByStatus(status: string): number { return this.notifications.filter(n => n.status === status).length; }
  countDelivered(): number { return this.notifications.filter(n => n.status === 'SENT' || n.status === 'READ').length; }
  countBySeverity(severity: string): number { return this.notifications.filter(n => n.severity === severity).length; }

  formatDate(value?: string): string {
    if (!value) return 'Sin fecha';
    return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  }

  channelLabel(value: string): string {
    const map: Record<string, string> = { EMAIL: 'Correo', INTERNAL: 'Interna', WHATSAPP: 'WhatsApp', SMS: 'SMS' };
    return map[value] || value;
  }

  channelIcon(value: string): string {
    const map: Record<string, string> = { EMAIL: '✉', INTERNAL: '🔔', WHATSAPP: '☘', SMS: '💬' };
    return map[value] || '✉';
  }

  severityLabel(value: string): string {
    const map: Record<string, string> = { CRITICAL: 'Crítica', HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja' };
    return map[value] || value;
  }

  statusLabel(value: string): string {
    const map: Record<string, string> = { PENDING: 'Pendiente', SENT: 'Enviado', READ: 'Leído', FAILED: 'Fallido' };
    return map[value] || value;
  }

  statusClass(value: string): string {
    const map: Record<string, string> = { PENDING: 'analisis', SENT: 'detectado', READ: 'cerrado', FAILED: 'CRITICAL' };
    return map[value] || 'info';
  }

  readSubtext(value: string): string {
    if (value === 'READ') return 'Leído';
    if (value === 'SENT') return 'Entregado';
    if (value === 'FAILED') return 'No entregado';
    return 'En espera';
  }

  riskClass(value: string): string {
    const map: Record<string, string> = { CRITICAL: 'risk-critical', HIGH: 'risk-high', MEDIUM: 'risk-medium', LOW: 'risk-low' };
    return map[value] || '';
  }

  cleanRecipient(value: string): string {
    return value?.replace('whatsapp:', '') || '';
  }

  eventCode(n: NotificationItem): string {
    return n.event?.id ? `EVT-2026-${String(n.event.id).padStart(6, '0')}` : `NOT-${String(n.id).padStart(6, '0')}`;
  }

  markAs(status: 'READ' | 'SENT'): void {
    if (!this.selected) return;
    const id = this.selected.id;
    this.api.patch<NotificationItem>(`/notifications/${id}/status`, { status }).subscribe({
      next: updated => {
        this.notifications = this.notifications.map(n => n.id === id ? updated : n);
        this.selected = updated;
      },
      error: () => {
        this.selected = { ...this.selected!, status };
        this.notifications = this.notifications.map(n => n.id === id ? this.selected! : n);
      }
    });
  }
}
