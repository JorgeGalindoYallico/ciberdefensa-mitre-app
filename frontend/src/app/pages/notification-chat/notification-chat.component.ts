import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

interface NotificationItem {
  id: number;
  recipientName?: string;
  recipient: string;
  channel: 'EMAIL' | 'INTERNAL' | 'WHATSAPP' | 'SMS' | 'TELEGRAM' | string;
  subject: string;
  message: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string;
  status: 'PENDING' | 'SENT' | 'READ' | 'FAILED' | string;
  createdAt?: string;
  sentAt?: string;
  direction?: 'OUTBOUND' | 'INBOUND' | string;
  alert?: any;
  event?: any;
}

interface ChatGroup {
  key: string;
  recipient: string;
  channel: string;
  name: string;
  lastMessage: string;
  lastDate?: string;
  unread: number;
  failed: number;
  messages: NotificationItem[];
}

@Component({
  selector: 'app-notification-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="chat-dashboard">
  <div class="chat-title-row">
    <div>
      <h1>Chat de Alertas</h1>
      <p>Comunicación y seguimiento de alertas de ciberseguridad</p>
    </div>
    <div class="chat-actions">
      <button class="cyber-btn secondary" (click)="load()" [disabled]="refreshing">{{ refreshing ? 'Actualizando...' : '↻ Actualizar' }}</button>
      <button class="cyber-btn" (click)="markConversationAsRead()" [disabled]="!selected">✓ Marcar conversación como leída</button>
    </div>
  </div>

  <section class="metric-row">
    <article class="metric-card blue"><div class="metric-icon">👥</div><div><strong>{{ groups.length }}</strong><span>Destinatarios<br>activos</span></div></article>
    <article class="metric-card orange"><div class="metric-icon">➤</div><div><strong>{{ sentCount() }}</strong><span>Mensajes<br>enviados hoy</span></div></article>
    <article class="metric-card green"><div class="metric-icon">🛡</div><div><strong>{{ countByStatus('READ') }}</strong><span>Confirmados en<br>el sistema</span></div></article>
    <article class="metric-card red"><div class="metric-icon">⚠</div><div><strong>{{ countByStatus('FAILED') }}</strong><span>Requieren revisión<br>de canal / credenciales</span></div></article>
  </section>

  <section class="chat-workspace" *ngIf="selected; else noChat">
    <aside class="conversation-list">
      <div class="search-box"><input [(ngModel)]="keyword" placeholder="Buscar por destinatario o canal..."><button>⌕</button></div>
      <div class="conversation-scroll">
        <button *ngFor="let g of filteredGroups()" class="conversation-item" [class.active]="g.key === selected.key" (click)="selectGroup(g)">
          <div class="contact-avatar" [ngClass]="channelClass(g.channel)">{{ channelIcon(g.channel) }}</div>
          <div class="contact-main"><div class="contact-line"><strong>{{ g.name }}</strong><small>{{ formatTime(g.lastDate) }}</small></div><p>{{ g.lastMessage }}</p></div>
        </button>
      </div>
    </aside>

    <main class="thread-panel">
      <header class="thread-header">
        <div class="contact-avatar large" [ngClass]="channelClass(selected.channel)">{{ channelIcon(selected.channel) }}</div>
        <div><h2>{{ selected.name }}</h2><p>{{ channelLabel(selected.channel) }} • {{ selected.recipient }}</p></div>
        <span class="message-pill">Conversación activa</span><span class="ellipsis">⋮</span>
      </header>

      <div class="thread-body">
        <article *ngFor="let msg of selected.messages" class="message-bubble" [class.inbound]="isInbound(msg)" [class.outbound]="!isInbound(msg)" [ngClass]="statusClass(msg.status)">
          <div class="message-head"><strong>{{ msg.subject }}</strong><span class="severity" [ngClass]="msg.severity">{{ isInbound(msg) ? 'Recibido' : severityLabel(msg.severity) }}</span></div>
          <p>{{ msg.message }}</p>
          <footer><span>{{ formatDate(msg.sentAt || msg.createdAt) }}</span><b [ngClass]="statusClass(msg.status)">{{ isInbound(msg) ? '↩ Respuesta recibida' : readIcon(msg.status) + ' ' + statusLabel(msg.status) }}</b></footer>
          <div class="message-actions" *ngIf="!isInbound(msg)"><button (click)="markAs(msg,'READ')">Marcar leído</button><button (click)="markAs(msg,'SENT')">Confirmar enviado</button></div>
        </article>
      </div>

      <div class="composer">
        <span>📎</span>
        <input [(ngModel)]="newMessage" (keyup.enter)="sendChatMessage()" placeholder="Escribe un mensaje de seguimiento para {{ selected.name }}...">
        <span>☺</span>
        <button (click)="sendChatMessage()" [disabled]="sendingMessage || !newMessage.trim()">➤ {{ sendingMessage ? 'Enviando...' : 'Enviar' }}</button>
      </div>
      <p class="composer-help">El mensaje será enviado por {{ channelLabel(selected.channel) }} a {{ selected.recipient }}.</p>
    </main>

    <aside class="detail-panel">
      <section class="detail-card">
        <div class="detail-head"><h3>Detalle de la alerta</h3><span class="glow-dot"></span></div>
        <span class="severity big" [ngClass]="selectedMessage()?.severity || 'HIGH'">{{ severityLabel(selectedMessage()?.severity || 'HIGH') }}</span>
        <dl>
          <div><dt>Evento</dt><dd>{{ eventType(selectedMessage()) }}</dd></div>
          <div><dt>Activo afectado</dt><dd>{{ assetName(selectedMessage()) }}</dd></div>
          <div><dt>Usuario relacionado</dt><dd>{{ username(selectedMessage()) }}</dd></div>
          <div><dt>Origen</dt><dd>{{ origin(selectedMessage()) }}</dd></div>
          <div><dt>Severidad</dt><dd>{{ selectedMessage()?.severity || 'HIGH' }}</dd></div>
          <div><dt>Técnica MITRE</dt><dd>{{ mitreName(selectedMessage()) }}</dd></div>
          <div><dt>Fecha y hora</dt><dd>{{ formatDate(selectedMessage()?.sentAt || selectedMessage()?.createdAt) }}</dd></div>
        </dl>
      </section>
      <section class="detail-card follow">
        <div class="detail-head"><h3>Seguimiento</h3><span class="severity" [ngClass]="selectedMessage()?.severity || 'HIGH'">{{ severityLabel(selectedMessage()?.severity || 'HIGH') }}</span></div>
        <p>Último seguimiento enviado</p><strong>{{ lastOutboundDate() }}</strong>
        <div class="detail-actions"><button (click)="markConversationAsRead()">Marcar leído</button><button (click)="confirmLastSent()">Confirmar enviado</button></div>
      </section>
    </aside>
  </section>

  <ng-template #noChat>
    <section class="no-chat"><strong>No hay conversaciones todavía.</strong><p>Cuando envíes una alerta por WhatsApp, correo o SMS, aparecerá aquí.</p></section>
  </ng-template>
</div>
  `,
  styles: [`
    .chat-dashboard{margin:-22px -26px -34px;padding:24px 26px 30px;min-height:calc(100vh - 74px);background:radial-gradient(circle at 50% 15%,rgba(19,100,255,.22),transparent 32%),linear-gradient(135deg,#03142f,#041e43 55%,#020d1d);color:#e9f4ff}.chat-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:20px}.chat-title-row h1{margin:0 0 8px;font-size:30px;font-weight:950;letter-spacing:-.03em}.chat-title-row p{margin:0;color:#9db5d0}.chat-actions{display:flex;gap:10px;flex-wrap:wrap}.cyber-btn{border:1px solid rgba(45,134,255,.55);background:linear-gradient(180deg,#197dff,#0958db);color:#fff;border-radius:12px;padding:11px 16px;font-weight:900;box-shadow:0 14px 26px rgba(9,91,225,.24)}.cyber-btn.secondary{background:rgba(5,29,64,.76);color:#cfe5ff}.cyber-btn:disabled{opacity:.55}.metric-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-bottom:18px}.metric-card{border:1px solid rgba(65,138,255,.16);background:rgba(6,31,70,.78);border-radius:18px;padding:22px 24px;display:flex;align-items:center;gap:20px;box-shadow:0 20px 42px rgba(0,0,0,.22);position:relative;overflow:hidden}.metric-card:before{content:'';position:absolute;left:0;top:16px;bottom:16px;width:4px;border-radius:99px;background:#1484ff}.metric-card.orange:before{background:#ffad33}.metric-card.green:before{background:#28d994}.metric-card.red:before{background:#ff465c}.metric-icon{width:58px;height:58px;border-radius:16px;display:grid;place-items:center;font-size:28px;background:rgba(22,118,255,.12);color:#56a9ff}.orange .metric-icon{color:#ffad33}.green .metric-icon{color:#28d994}.red .metric-icon{color:#ff5366}.metric-card strong{display:block;font-size:32px;color:#fff}.metric-card span{display:block;color:#c2d6ee;font-weight:780;line-height:1.3}.chat-workspace{display:grid;grid-template-columns:370px 1fr 340px;gap:14px;min-height:680px}.conversation-list,.thread-panel,.detail-panel{min-width:0}.conversation-list{border:1px solid rgba(65,138,255,.18);background:rgba(5,28,63,.76);border-radius:18px;padding:12px;box-shadow:0 22px 48px rgba(0,0,0,.24);display:flex;flex-direction:column}.search-box{height:48px;border:1px solid rgba(130,180,255,.18);border-radius:12px;background:rgba(1,15,34,.55);display:grid;grid-template-columns:1fr 42px;align-items:center;margin-bottom:12px}.search-box input{background:transparent;border:0;color:#eaf4ff;outline:0;padding:0 14px}.search-box input::placeholder,.composer input::placeholder{color:#7f97b4}.search-box button{background:transparent;border:0;color:#a6bdd8}.conversation-scroll{overflow:auto;display:grid;gap:8px;padding-right:4px}.conversation-item{position:relative;width:100%;border:1px solid transparent;background:rgba(8,39,84,.42);border-radius:14px;padding:12px;display:grid;grid-template-columns:46px 1fr;gap:10px;text-align:left;color:#e9f4ff;transition:.15s}.conversation-item:hover,.conversation-item.active{background:rgba(16,76,163,.62);border-color:#1681ff;box-shadow:0 0 0 1px rgba(15,121,255,.28)}.contact-avatar{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(255,255,255,.12);font-weight:950;background:rgba(23,120,255,.12);color:#7cbaff}.contact-avatar.whatsapp{background:rgba(25,209,121,.14);color:#2ce48a}.contact-avatar.email{background:rgba(28,123,255,.14);color:#64adff}.contact-avatar.sms{background:rgba(255,178,45,.14);color:#ffbf4f}.contact-avatar.internal{background:rgba(255,183,30,.16);color:#ffc250}.contact-avatar.large{width:54px;height:54px;font-size:22px}.contact-main{min-width:0}.contact-line{display:flex;align-items:center;justify-content:space-between;gap:8px}.contact-line strong{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.contact-line small{font-size:11px;color:#98adc7}.contact-main p{margin:5px 0 0;color:#91a8c4;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.count{align-self:end;justify-self:end;min-width:22px;height:22px;border-radius:999px;display:grid;place-items:center;background:#18c987;color:#021a32;font-size:11px;font-weight:950}.count.bad{background:#ff5366;color:#fff}.thread-panel{border:1px solid rgba(65,138,255,.18);background:rgba(5,28,63,.76);border-radius:18px;box-shadow:0 22px 48px rgba(0,0,0,.24);display:flex;flex-direction:column;overflow:hidden}.thread-header{height:76px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;align-items:center;gap:12px;background:rgba(3,22,50,.66)}.thread-header h2{margin:0;font-size:17px;color:#fff}.thread-header p{margin:3px 0 0;color:#9ab0cc;font-weight:800;font-size:12px}.message-pill{margin-left:auto;border:1px solid rgba(54,140,255,.26);background:rgba(18,83,180,.25);color:#8ac2ff;border-radius:10px;padding:8px 12px;font-weight:900;font-size:12px}.ellipsis{font-size:24px;color:#9bb1cc}.thread-body{flex:1;overflow:auto;padding:24px;background:radial-gradient(circle at 48% 42%,rgba(58,129,255,.14),transparent 28%),linear-gradient(135deg,rgba(9,43,93,.55),rgba(1,15,34,.75));position:relative}.thread-body:before{content:'🔒';position:absolute;inset:0;display:grid;place-items:center;font-size:140px;color:rgba(140,183,255,.06);pointer-events:none}.message-bubble{position:relative;z-index:1;max-width:70%;margin:0 0 18px auto;padding:16px 18px;border-radius:18px 18px 6px 18px;background:linear-gradient(180deg,#dfffd6,#c9f9c2);border:1px solid rgba(178,255,172,.58);box-shadow:0 14px 30px rgba(0,0,0,.18);color:#09253c}.message-bubble.inbound{margin-left:0;margin-right:auto;border-radius:18px 18px 18px 6px;background:rgba(8,34,75,.86);border-color:rgba(98,157,255,.32);color:#e6f2ff}.message-bubble.FAILED{background:#ffe2e5;border-color:#ff9aa5}.message-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}.message-head strong{font-size:14px}.severity{border:1px solid transparent;border-radius:8px;padding:5px 9px;font-size:11px;font-weight:950;white-space:nowrap}.severity.CRITICAL{background:#fff0f0;color:#ff2845;border-color:#ffbac2}.severity.HIGH{background:#fff4e7;color:#e97800;border-color:#ffd5a3}.severity.MEDIUM{background:#fff8dd;color:#b67b00;border-color:#ffe7a4}.severity.LOW{background:#e8fbf1;color:#14a760;border-color:#bff1d7}.severity.big{display:inline-flex;margin:8px 0 14px}.message-bubble p{white-space:pre-line;line-height:1.52;margin:0}.message-bubble footer{display:flex;justify-content:flex-end;gap:10px;align-items:center;margin-top:14px;color:#56758f;font-size:11px;font-weight:850}.message-bubble.inbound footer{color:#8eabc8}.message-bubble footer b{font-weight:950}.message-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}.message-actions button,.detail-actions button{border:1px solid rgba(15,103,255,.22);background:#eff6ff;color:#075ee3;border-radius:8px;padding:7px 10px;font-size:12px;font-weight:900}.composer{display:grid;grid-template-columns:42px 1fr 42px auto;gap:10px;align-items:center;padding:14px 16px;border-top:1px solid rgba(255,255,255,.08);background:rgba(2,16,38,.9)}.composer span{color:#a6bdd8;text-align:center}.composer input{height:46px;border:0;background:rgba(255,255,255,.04);color:#eaf4ff;outline:0;border-radius:12px;padding:0 14px}.composer button{height:46px;border:0;border-radius:12px;background:linear-gradient(180deg,#2189ff,#075dff);color:#fff;font-weight:950;padding:0 18px}.composer button:disabled{opacity:.5}.composer-help{margin:0;padding:0 16px 13px;color:#8da5c2;font-size:12px;background:rgba(2,16,38,.9)}.detail-panel{display:grid;gap:14px}.detail-card{border:1px solid rgba(65,138,255,.18);background:rgba(5,28,63,.82);border-radius:18px;padding:18px;box-shadow:0 22px 48px rgba(0,0,0,.22)}.detail-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.08);padding-bottom:14px;margin-bottom:12px}.detail-head h3{margin:0;color:#fff;font-size:17px}.glow-dot{width:8px;height:8px;border-radius:50%;background:#ff344f;box-shadow:0 0 22px #ff344f}.detail-card dl{display:grid;gap:12px;margin:0}.detail-card dl div{display:grid;grid-template-columns:34px 1fr;gap:8px}.detail-card dt{grid-column:2;color:#93abc8;font-size:12px}.detail-card dd{grid-column:2;margin:0;color:#eaf4ff;font-weight:800;font-size:13px}.follow p{color:#93abc8;margin:8px 0 4px}.follow strong{display:block;color:#fff;margin-bottom:16px}.detail-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}.detail-actions button:last-child{background:linear-gradient(180deg,#2189ff,#075dff);color:#fff;border:0}.no-chat{margin-top:18px;border:1px solid rgba(65,138,255,.18);background:rgba(5,28,63,.76);border-radius:18px;padding:40px;text-align:center;color:#dcecff}.message-bubble,.message-bubble.inbound,.message-bubble.SENT,.message-bubble.READ,.message-bubble.PENDING,.message-bubble.FAILED{background:rgba(8,34,75,.88)!important;border-color:rgba(98,157,255,.32)!important;color:#e6f2ff!important}.message-bubble{box-shadow:0 14px 30px rgba(0,0,0,.2)!important}.message-bubble footer,.message-bubble.inbound footer{color:#9bb7d7!important}.message-bubble .severity{background:rgba(65,138,255,.16)!important;color:#a9d0ff!important;border-color:rgba(65,138,255,.28)!important}.message-actions button{background:rgba(65,138,255,.14)!important;color:#d9ecff!important;border-color:rgba(65,138,255,.28)!important}@media(max-width:1400px){.chat-workspace{grid-template-columns:330px 1fr}.detail-panel{display:none}.metric-row{grid-template-columns:repeat(2,1fr)}}@media(max-width:900px){.chat-dashboard{margin:-16px;padding:16px}.chat-workspace{grid-template-columns:1fr}.conversation-list{max-height:340px}.message-bubble{max-width:94%}.metric-row{grid-template-columns:1fr}.chat-title-row{flex-direction:column}}
  `]
})
export class NotificationChatComponent implements OnInit, OnDestroy {
  keyword = '';
  refreshing = false;
  notifications: NotificationItem[] = [];
  groups: ChatGroup[] = [];
  selected?: ChatGroup;
  newMessage = '';
  sendingMessage = false;
  private refreshTimer?: any;

  private demo: NotificationItem[] = [
    { id: 1, recipientName: 'Joao Adriano Bernabe Hidalgo', recipient: 'whatsapp:+51998365520', channel: 'WHATSAPP', severity: 'CRITICAL', status: 'SENT', direction: 'OUTBOUND', subject: 'ALERTA CRÍTICA: posible filtración de datos', message: 'Se detectó un posible riesgo de filtración de datos en el entorno del colegio. Revisar dashboard, alertas y MITRE ATT&CK.', createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(), sentAt: new Date(Date.now() - 1000 * 60 * 18).toISOString() },
    { id: 2, recipientName: 'Jorge Matías Galindo Yallico', recipient: 'whatsapp:+51975957246', channel: 'WHATSAPP', severity: 'HIGH', status: 'SENT', direction: 'OUTBOUND', subject: 'ALERTA DE CIBERDEFENSA: riesgo preventivo detectado', message: 'Se detectó lectura masiva y transferencia de documentos académicos hacia un servicio externo no autorizado. El evento involucra datos sensibles de estudiantes y puede representar un intento de exfiltración de información.', createdAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(), sentAt: new Date(Date.now() - 1000 * 60 * 8).toISOString() }
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
    this.refreshTimer = setInterval(() => this.load(false), 5000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  load(showSpinner: boolean = true): void {
    const selectedKey = this.selected?.key;
    if (showSpinner) this.refreshing = true;
    this.api.get<NotificationItem[]>('/notifications', { t: Date.now() }).subscribe({
      next: data => { this.notifications = this.prepareNotifications(data && data.length ? data : this.demo); this.buildGroups(selectedKey); this.autoMarkSelectedAsRead(); if (showSpinner) this.refreshing = false; },
      error: () => { this.notifications = this.prepareNotifications(this.demo); this.buildGroups(selectedKey); this.autoMarkSelectedAsRead(); if (showSpinner) this.refreshing = false; }
    });
  }

  private prepareNotifications(items: NotificationItem[]): NotificationItem[] {
    return (items || []).filter(n => n && n.recipient).map(n => ({ ...n, recipientName: this.cleanRecipientName(n), direction: this.direction(n) }));
  }

  private direction(n: NotificationItem): string {
    const raw = (n.direction || '').toUpperCase();
    if (raw === 'INBOUND' || raw === 'INCOMING') return 'INBOUND';
    if ((n.subject || '').toLowerCase().includes('respuesta recibida')) return 'INBOUND';
    return 'OUTBOUND';
  }

  private cleanRecipientName(n: NotificationItem): string {
    const current = (n.recipientName || '').trim();
    if (current && current !== 'Administrador TI' && !current.startsWith('Responsable TI')) return current;
    return this.displayName(n);
  }

  buildGroups(selectedKey?: string): void {
    const map = new Map<string, ChatGroup>();
    const sorted = [...this.notifications].sort((a, b) => new Date(a.createdAt || a.sentAt || '').getTime() - new Date(b.createdAt || b.sentAt || '').getTime());
    for (const n of sorted) {
      const key = `${n.channel}|${n.recipient}`;
      if (!map.has(key)) map.set(key, { key, recipient: n.recipient, channel: n.channel, name: this.displayName(n), lastMessage: '', lastDate: undefined, unread: 0, failed: 0, messages: [] });
      const group = map.get(key)!;
      group.messages.push(n);
      group.name = this.bestGroupName(group.name, n);
      group.lastMessage = n.subject || n.message;
      group.lastDate = n.sentAt || n.createdAt;
      group.unread = 0;
      if (n.status === 'FAILED') group.failed++;
    }
    this.groups = Array.from(map.values()).sort((a, b) => new Date(b.lastDate || '').getTime() - new Date(a.lastDate || '').getTime());
    const keep = selectedKey || this.selected?.key;
    this.selected = keep ? (this.groups.find(g => g.key === keep) || this.groups[0]) : this.groups[0];
  }

  private bestGroupName(current: string, n: NotificationItem): string {
    const candidate = this.displayName(n);
    return candidate.startsWith('Responsable TI') && !current.startsWith('Responsable TI') ? current : candidate;
  }

  filteredGroups(): ChatGroup[] {
    const k = this.keyword.toLowerCase().trim();
    if (!k) return this.groups;
    return this.groups.filter(g => [g.name, g.recipient, g.channel, g.lastMessage].join(' ').toLowerCase().includes(k));
  }

  selectGroup(group: ChatGroup): void { this.selected = group; this.autoMarkSelectedAsRead(); }

  private autoMarkSelectedAsRead(): void {
    if (!this.selected) return;
    const pending = this.selected.messages.filter(m => !this.isInbound(m) && m.status !== 'READ' && m.status !== 'FAILED');
    if (!pending.length) return;
    pending.forEach(m => this.markAs(m, 'READ'));
  }

  markConversationAsRead(): void {
    if (!this.selected) return;
    const pending = this.selected.messages.filter(m => !this.isInbound(m) && m.status !== 'READ' && m.status !== 'FAILED');
    if (!pending.length) return;
    pending.forEach(m => this.markAs(m, 'READ'));
  }

  confirmLastSent(): void {
    const last = [...(this.selected?.messages || [])].reverse().find(m => !this.isInbound(m));
    if (last) this.markAs(last, 'SENT');
  }

  markAs(message: NotificationItem, status: 'READ' | 'SENT'): void {
    this.api.patch<NotificationItem>(`/notifications/${message.id}/status`, { status }).subscribe({
      next: updated => { this.notifications = this.prepareNotifications(this.notifications.map(n => n.id === updated.id ? updated : n)); this.buildGroups(this.selected?.key); },
      error: () => { this.notifications = this.prepareNotifications(this.notifications.map(n => n.id === message.id ? { ...n, status } : n)); this.buildGroups(this.selected?.key); }
    });
  }

  sendChatMessage(): void {
    if (!this.selected || !this.newMessage.trim()) return;
    const selectedKey = this.selected.key;
    const body = { recipient: this.selected.recipient, channel: this.selected.channel, recipientName: this.selected.name, subject: 'Seguimiento de alerta preventiva', message: this.newMessage.trim() };
    this.sendingMessage = true;
    this.api.post<NotificationItem>('/notifications/chat-message', body).subscribe({
      next: created => { this.newMessage = ''; this.notifications = this.prepareNotifications([...this.notifications, created]); this.buildGroups(selectedKey); this.sendingMessage = false; },
      error: () => {
        const fallback: NotificationItem = { id: Date.now(), recipientName: this.selected?.name, recipient: this.selected?.recipient || '', channel: this.selected?.channel || 'WHATSAPP', severity: 'HIGH', status: 'FAILED', direction: 'OUTBOUND', subject: 'Seguimiento de alerta preventiva', message: body.message, createdAt: new Date().toISOString(), sentAt: new Date().toISOString() };
        this.newMessage = ''; this.notifications = this.prepareNotifications([...this.notifications, fallback]); this.buildGroups(selectedKey); this.sendingMessage = false;
      }
    });
  }

  isInbound(message: NotificationItem): boolean { return (message.direction || '').toUpperCase() === 'INBOUND'; }
  selectedMessage(): NotificationItem | undefined { return [...(this.selected?.messages || [])].reverse().find(m => !this.isInbound(m)) || this.selected?.messages[0]; }
  lastOutboundDate(): string { const last = [...(this.selected?.messages || [])].reverse().find(m => !this.isInbound(m)); return this.formatDate(last?.sentAt || last?.createdAt); }
  sentCount(): number { return this.notifications.filter(n => n.status === 'SENT' || n.status === 'READ').length; }
  countByStatus(status: string): number { return this.notifications.filter(n => n.status === status).length; }

  displayName(n: NotificationItem): string {
    const cleanName = (n.recipientName || '').trim();
    if (cleanName && cleanName !== 'Administrador TI' && !cleanName.startsWith('Responsable TI')) return cleanName;
    if ((n.recipient || '').includes('51975957246')) return 'Jorge Matías Galindo Yallico';
    if ((n.recipient || '').includes('51998365520')) return 'Joao Adriano Bernabe Hidalgo';
    if ((n.recipient || '').includes('asistente.recomendaciones') || (n.subject || '').toLowerCase().includes('recomendación automática')) return 'Asistente de Recomendaciones TI';
    if (n.channel === 'INTERNAL') return 'Panel interno';
    if (n.channel === 'EMAIL') return this.nameFromEmail(n.recipient);
    if (n.channel === 'WHATSAPP' || n.channel === 'SMS') return this.nameFromPhone(n.recipient);
    return n.recipient || 'Responsable TI';
  }

  private nameFromPhone(value: string): string {
    const digits = (value || '').replace(/\D/g, '');
    return digits ? `Responsable TI ${digits.slice(-4)}` : 'Responsable TI';
  }

  private nameFromEmail(value: string): string {
    if (!value) return 'Responsable TI';
    const local = value.split('@')[0].replace(/[._-]+/g, ' ').trim();
    return local ? local.replace(/\b\w/g, c => c.toUpperCase()) : value;
  }

  channelLabel(value: string): string { return ({ EMAIL: 'Correo', INTERNAL: 'Interna', WHATSAPP: 'WhatsApp', SMS: 'SMS', TELEGRAM: 'Telegram' } as Record<string, string>)[value] || value; }
  channelIcon(value: string): string { return ({ EMAIL: '✉', INTERNAL: '🤖', WHATSAPP: '☘', SMS: '💬', TELEGRAM: '✈' } as Record<string, string>)[value] || '💬'; }
  channelClass(value: string): string { return 'email'; }
  severityLabel(value: string): string { return ({ CRITICAL: 'Crítico', HIGH: 'Alto', MEDIUM: 'Medio', LOW: 'Bajo' } as Record<string, string>)[value] || value; }
  statusLabel(value: string): string { return ({ PENDING: 'Pendiente', SENT: 'Enviado', READ: 'Leído', FAILED: 'Fallido' } as Record<string, string>)[value] || value; }
  statusClass(value: string): string { return ({ PENDING: 'PENDING', SENT: 'SENT', READ: 'READ', FAILED: 'FAILED' } as Record<string, string>)[value] || 'SENT'; }
  readIcon(value: string): string { return ({ PENDING: '◷', SENT: '✓', READ: '✓✓', FAILED: '!' } as Record<string, string>)[value] || '✓'; }

  eventType(n?: NotificationItem): string { return n?.event?.eventType || n?.alert?.event?.eventType || 'No especificado'; }
  assetName(n?: NotificationItem): string {
    const asset = n?.event?.asset || n?.alert?.asset || n?.alert?.event?.asset;
    return asset ? `${asset.code || ''} - ${asset.name || ''}`.replace(/^ - /, '') : 'Sin activo asociado';
  }
  username(n?: NotificationItem): string { return n?.event?.username || n?.alert?.event?.username || 'No especificado'; }
  origin(n?: NotificationItem): string { return n?.event?.source || n?.alert?.event?.source || 'No especificado'; }
  mitreName(n?: NotificationItem): string {
    const mitre = n?.event?.mitreTechnique || n?.alert?.mitreTechnique || n?.alert?.event?.mitreTechnique;
    return mitre ? `${mitre.techniqueId || ''} - ${mitre.techniqueName || ''}`.replace(/^ - /, '') : 'Sin técnica MITRE asociada';
  }

  formatDate(value?: string): string {
    if (!value) return 'Sin fecha';
    return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  }
  formatTime(value?: string): string { return value ? new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : ''; }
}
