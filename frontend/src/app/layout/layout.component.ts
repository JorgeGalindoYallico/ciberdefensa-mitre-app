import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <div class="shell" [class.director-mode]="isDirector()">
    <aside class="sidebar">
      <div class="brand">
        <div class="shield">🔒</div>
        <div><strong>CIBER<span>DEFENSA</span></strong><small>Sistema de Ciberdefensa<br/>Táctica basado en<br/>MITRE ATT&amp;CK</small></div>
      </div>

      <nav *ngIf="!isDirector(); else directorMenu">
        <a routerLink="/dashboard" routerLinkActive="active"><span>⌂</span>Dashboard</a>
        <a routerLink="/events" routerLinkActive="active"><span>☷</span>Eventos de Seguridad</a>
        <a routerLink="/alerts" routerLinkActive="active"><span>♢</span>Alertas</a>
        <a routerLink="/mitre" routerLinkActive="active"><span>◎</span>MITRE ATT&amp;CK</a>
        <a routerLink="/reports" routerLinkActive="active"><span>▤</span>Reportes</a>
        <a routerLink="/auth-logs" routerLinkActive="active"><span>♙</span>Intentos Fallidos</a>
        <a routerLink="/notifications" routerLinkActive="active"><span>✉</span>Notificaciones</a>
        <a routerLink="/riesgo-preventivo" routerLinkActive="active"><span>🧭</span>Riesgo Preventivo</a>
        <a routerLink="/correlacion-preventiva" routerLinkActive="active"><span>🧬</span>Correlación Preventiva</a>
        <a routerLink="/chat-alertas" routerLinkActive="active"><span>💬</span>Chat de Alertas</a>
      </nav>

      <ng-template #directorMenu>
        <nav>
          <a routerLink="/director-dashboard" routerLinkActive="active"><span>⌂</span>Dashboard Ejecutivo</a>
          <a routerLink="/reports" routerLinkActive="active"><span>▤</span>Reportes</a>
          <a routerLink="/director-summary" routerLinkActive="active"><span>▣</span>Resumen Ejecutivo</a>
          <a routerLink="/alerts" routerLinkActive="active"><span>🔔</span>Alertas</a>
          <a routerLink="/alerts" routerLinkActive="active"><span>⚠</span>Incidentes Críticos</a>
          <a routerLink="/riesgo-preventivo" routerLinkActive="active"><span>◎</span>Riesgos Institucionales</a>
          <a routerLink="/correlacion-preventiva" routerLinkActive="active"><span>🧬</span>Cadenas Preventivas</a>
          <a routerLink="/director-recommendations" routerLinkActive="active"><span>💡</span>Recomendaciones TI</a>
          <a routerLink="/director-history" routerLinkActive="active"><span>◷</span>Historial de Revisiones</a>
          <a routerLink="/director-settings" routerLinkActive="active"><span>⚙</span>Configuración</a>
        </nav>
      </ng-template>

      <button class="logout-bottom" (click)="auth.logout()" title="Cerrar sesión">
        <span class="logout-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18"><path d="M10 6H6.8A1.8 1.8 0 0 0 5 7.8v8.4A1.8 1.8 0 0 0 6.8 18H10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13 8l4 4-4 4M17 12H9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        Cerrar sesión
      </button>
    </aside>
    <main>
      <header class="topbar" [class.cyber-topbar]="isDirector() || isChatRoute()">
        <div></div>
        <div class="top-actions">
          <div class="user-pill">
            <div class="avatar">●</div>
            <div>
              <strong>{{auth.user()?.name || (isDirector() ? 'Director del Colegio' : 'Administrador TI')}}</strong>
              <small>Rol: {{ auth.roleLabel() }}</small>
            </div>
            <span class="chevron">⌄</span>
          </div>
          <button class="logout-top" (click)="auth.logout()" title="Cerrar sesión">
            <span class="logout-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M10 6H6.8A1.8 1.8 0 0 0 5 7.8v8.4A1.8 1.8 0 0 0 6.8 18H10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13 8l4 4-4 4M17 12H9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
            Cerrar sesión
          </button>
          <div class="clock" title="Fecha y hora actual">
            <span class="clock-icon">▣</span>
            <span>{{ currentDateTime }}</span>
          </div>
        </div>
      </header>
      <section class="content"><router-outlet /></section>
    </main>
  </div>
  `,
  styles: [`
    .shell{min-height:100vh;display:grid;grid-template-columns:215px 1fr;background:#f7faff}.sidebar{background:linear-gradient(180deg,#071b3b,#001d3f 62%,#001a38);color:#fff;padding:24px 14px;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;box-shadow:12px 0 28px rgba(3,20,45,.12);overflow:auto}.brand{display:flex;gap:10px;align-items:flex-start;margin-bottom:24px}.shield{width:48px;height:58px;border:3px solid #0973ff;border-radius:14px 14px 22px 22px;display:grid;place-items:center;color:#fff;font-size:22px;background:rgba(10,86,200,.18)}.brand strong{display:block;font-size:18px;line-height:1;font-weight:900}.brand strong span{color:#2192ff}.brand small{display:block;font-size:11px;line-height:1.35;color:#d8e7ff;margin-top:5px}nav{display:grid;gap:8px}nav a{display:flex;align-items:center;gap:12px;padding:12px 12px;border-radius:8px;color:#e8f2ff;font-size:14px;font-weight:650;transition:.15s ease}nav a span{width:18px;text-align:center;font-size:18px;opacity:.96}nav a.active,nav a:hover{background:#085bff;color:#fff;box-shadow:0 10px 24px rgba(8,91,255,.22)}.director-mode .sidebar{background:radial-gradient(circle at 30% 70%,rgba(12,104,255,.22),transparent 24%),linear-gradient(180deg,#031733,#001a3a 58%,#00132c)}.director-mode nav a.active,.director-mode nav a:hover{background:rgba(12,100,255,.42);border:1px solid rgba(69,153,255,.28)}.logout-bottom{margin-top:auto;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;text-align:left;padding:11px 12px;font-weight:750;display:flex;gap:10px;align-items:center;border-radius:10px;transition:.15s ease}.logout-bottom:hover{background:rgba(255,255,255,.13);transform:translateY(-1px)}.logout-icon{display:inline-grid;place-items:center}.topbar{height:74px;background:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 22px;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:5}.topbar.cyber-topbar{background:linear-gradient(90deg,#031735,#041e45);border-bottom:1px solid rgba(67,135,255,.18);color:#eaf4ff}.top-actions{display:flex;align-items:center;gap:14px}.user-pill{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:999px;background:#f5f8ff;border:1px solid #e6eefc}.cyber-topbar .user-pill{background:rgba(8,36,78,.75);border-color:rgba(91,153,255,.22)}.avatar{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#e8f1ff;color:#0b2b57}.cyber-topbar .avatar{background:#082b60;color:#7bb8ff}.user-pill strong{display:block;font-size:13px}.user-pill small{display:block;font-size:11px;color:var(--muted)}.cyber-topbar .user-pill small{color:#94adc9}.chevron{color:#0b2b57;font-weight:900}.cyber-topbar .chevron{color:#9ec5ff}.logout-top{height:40px;border:1px solid #ffd1d1;background:#fff;color:#ef2b37;border-radius:10px;padding:0 14px;font-size:13px;font-weight:850;display:flex;align-items:center;gap:8px;cursor:pointer;box-shadow:0 8px 18px rgba(239,43,55,.05);transition:.15s ease}.cyber-topbar .logout-top{background:rgba(255,64,82,.09);border-color:rgba(255,87,104,.28);color:#ff6676}.logout-top:hover{background:#fff5f5;border-color:#ffb8b8;transform:translateY(-1px)}.clock{height:40px;display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid #e1e8f5;border-radius:10px;background:#f9fbff;font-size:13px;font-weight:700;color:#31445f;white-space:nowrap}.cyber-topbar .clock{background:rgba(7,34,74,.7);border-color:rgba(91,153,255,.2);color:#d8e8ff}.clock-icon{color:#0b67ff}.content{padding:22px 26px 34px;min-width:0}@media(max-width:900px){.shell{grid-template-columns:1fr}.sidebar{position:relative;height:auto}.topbar{height:auto;padding:12px}.top-actions{flex-wrap:wrap;justify-content:flex-end}.content{padding:16px}.clock{width:100%;justify-content:center}}
  `]
})
export class LayoutComponent implements OnInit, OnDestroy {
  currentDateTime = '';
  private timerId?: ReturnType<typeof setInterval>;

  constructor(public auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    if (this.auth.isDirector() && (this.router.url === '/' || this.router.url === '/dashboard')) {
      this.router.navigateByUrl('/director-dashboard');
    }
    this.updateDateTime();
    this.timerId = setInterval(() => this.updateDateTime(), 1000);
  }

  ngOnDestroy(): void {
    if (this.timerId) clearInterval(this.timerId);
  }

  isDirector(): boolean { return this.auth.isDirector(); }
  isChatRoute(): boolean { return this.router.url.includes('/chat-alertas'); }

  private updateDateTime(): void {
    const now = new Date();
    this.currentDateTime = new Intl.DateTimeFormat('es-PE', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
    }).format(now);
  }
}
