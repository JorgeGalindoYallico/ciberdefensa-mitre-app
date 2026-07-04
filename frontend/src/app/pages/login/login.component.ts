import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

type LoginProfile = 'ADMIN' | 'DIRECTOR';
type AuthMode = 'LOGIN' | 'REGISTER';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="login-cyber">
  <aside class="login-brand-panel">
    <div class="brand-main">
      <div class="brand-shield">🔒</div>
      <div>
        <h1>CIBER<span>DEFENSA</span></h1>
        <p>Sistema de Ciberdefensa<br>Táctica basado en<br>MITRE ATT&amp;CK™</p>
      </div>
    </div>
    <div class="brand-copy">
      <p>Protegemos a tu colegio con inteligencia, prevención y respuesta táctica.</p>
      <strong>Entorno seguro. Comunidad protegida.</strong>
    </div>
    <div class="feature-list">
      <div><span>🛡</span><strong>Prevención inteligente</strong><p>Monitoreo continuo y detección temprana de amenazas.</p></div>
      <div><span>◎</span><strong>Respuesta táctica</strong><p>Acciones guiadas por MITRE ATT&amp;CK para contener incidentes.</p></div>
      <div><span>▥</span><strong>Reportes ejecutivos</strong><p>Resumen claro de riesgos, incidentes y postura de seguridad.</p></div>
    </div>
    <small>© 2026 CIBERDEFENSA. Todos los derechos reservados.</small>
  </aside>

  <section class="login-visual">
    <div class="floating-card summary-card"><h3>Resumen ejecutivo</h3><div class="ring">72%</div><p>Postura de seguridad</p><ul><li><b>9</b> Incidentes activos</li><li><b>3</b> Riesgos críticos</li><li><b>246</b> Eventos evaluados</li></ul></div>
    <div class="floating-card line-card"><h3>Tendencia de incidentes</h3><svg viewBox="0 0 320 120"><polyline points="10,90 50,72 90,80 130,48 170,58 210,36 250,52 305,26" fill="none" stroke="#1e8bff" stroke-width="5" stroke-linecap="round"/><polyline points="10,103 50,92 90,99 130,82 170,85 210,70 250,78 305,55" fill="none" stroke="#ff5568" stroke-width="3" stroke-linecap="round"/></svg></div>
    <div class="holo-shield">🔒</div>
  </section>

  <section class="login-card">
    <div class="mode-tabs">
      <button type="button" [class.active]="mode === 'LOGIN'" (click)="switchMode('LOGIN')">Iniciar sesión</button>
      <button type="button" [class.active]="mode === 'REGISTER'" (click)="switchMode('REGISTER')">Crear cuenta</button>
    </div>

    <div class="role-selector">
      <span>👤</span>
      <select [(ngModel)]="profile" (ngModelChange)="applyProfile()">
        <option value="ADMIN">Rol: Administrador TI</option>
        <option value="DIRECTOR">Rol: Director del colegio</option>
      </select>
    </div>

    <div class="login-icon">🔒</div>
    <h2>{{ mode === 'LOGIN' ? (profile === 'DIRECTOR' ? 'Director del Colegio' : 'Administrador TI') : 'Crear cuenta segura' }}</h2>
    <p>
      {{ mode === 'LOGIN'
        ? (profile === 'DIRECTOR' ? 'Acceda para revisar reportes ejecutivos, incidentes y estado de seguridad institucional.' : 'Acceda para monitorear eventos, alertas, notificaciones y respuesta táctica.')
        : 'Registre un usuario con nombres, apellidos y rol. Al ingresar, el sistema mostrará el nombre completo y el rol asignado.' }}
    </p>

    <ng-container *ngIf="mode === 'REGISTER'">
      <div class="split-fields">
        <div>
          <label>Nombres</label>
          <div class="input-wrap"><span>👤</span><input [(ngModel)]="firstName" placeholder="Ej. Joao Adriano"></div>
        </div>
        <div>
          <label>Apellidos</label>
          <div class="input-wrap"><span>▣</span><input [(ngModel)]="lastName" placeholder="Ej. Bernabe Hidalgo"></div>
        </div>
      </div>
    </ng-container>

    <label>Correo institucional</label>
    <div class="input-wrap"><span>✉</span><input [(ngModel)]="email" type="email" placeholder="usuario [arroba] colegio.edu.pe"></div>

    <label>Contraseña</label>
    <div class="input-wrap"><span>🔐</span><input [(ngModel)]="password" [type]="showPassword ? 'text' : 'password'" placeholder="Mínimo 8 caracteres"><button type="button" (click)="showPassword=!showPassword">👁</button></div>

    <ng-container *ngIf="mode === 'REGISTER'">
      <label>Confirmar contraseña</label>
      <div class="input-wrap"><span>🔐</span><input [(ngModel)]="confirmPassword" [type]="showPassword ? 'text' : 'password'" placeholder="Repita la contraseña"></div>
    </ng-container>

    <div class="login-row" *ngIf="mode === 'LOGIN'">
      <label class="remember"><input type="checkbox" checked> Recordar sesión</label>
      <button class="link" type="button">¿Olvidó su contraseña?</button>
    </div>

    <button class="login-btn" [disabled]="loading" (click)="mode === 'LOGIN' ? submitLogin() : submitRegister()">
      🛡 {{ loading ? 'Validando...' : (mode === 'LOGIN' ? 'Iniciar sesión' : 'Crear cuenta e ingresar') }}
    </button>

    <p class="error" *ngIf="error">{{ error }}</p>
    <p class="success" *ngIf="success">{{ success }}</p>

    <div class="secure-line"><span></span>Acceso seguro y monitoreado<span></span></div>
    <div class="card-foot"><span>🔒 Tu sesión está protegida y queda auditada por el sistema.</span><b>MITRE ATT&amp;CK™</b></div>
    <p class="demo" *ngIf="mode === 'LOGIN'">Credenciales demo: {{ profile === 'DIRECTOR' ? 'director' : 'admin' }} [arroba] colegio.edu.pe</p>
  </section>
</div>
  `,
  styles: [`
    .login-cyber{min-height:100vh;display:grid;grid-template-columns:430px 1fr 660px;background:radial-gradient(circle at 46% 15%,rgba(21,105,255,.24),transparent 30%),linear-gradient(135deg,#03142d,#061f45 52%,#020d1f);color:#eaf4ff;overflow:hidden}.login-brand-panel{padding:54px 46px;display:flex;flex-direction:column;gap:34px;border-right:1px solid rgba(91,153,255,.15);background:linear-gradient(180deg,rgba(3,18,42,.86),rgba(4,25,55,.72));position:relative}.login-brand-panel:after{content:'';position:absolute;left:40px;right:40px;bottom:150px;height:170px;background:linear-gradient(120deg,transparent,rgba(17,112,255,.18),transparent);clip-path:polygon(0 86%,40% 72%,58% 76%,100% 55%,100% 100%,0 100%);opacity:.55}.brand-main{display:flex;gap:22px;align-items:flex-start}.brand-shield{width:80px;height:96px;border:4px solid #117cff;border-radius:22px 22px 38px 38px;display:grid;place-items:center;font-size:38px;color:#69b5ff;background:rgba(10,86,200,.12);box-shadow:0 0 28px rgba(24,119,255,.16)}.brand-main h1{font-size:34px;margin:0 0 10px;font-weight:950;letter-spacing:-.03em}.brand-main h1 span{color:#2697ff}.brand-main p{line-height:1.45;margin:0;color:#d9e8fb}.brand-copy{padding-top:22px;border-top:1px solid rgba(255,255,255,.1)}.brand-copy p{font-size:20px;line-height:1.4;color:#d7e7fb}.brand-copy strong{color:#168bff;font-size:18px}.feature-list{display:grid;gap:26px;margin-top:auto;z-index:1}.feature-list div{display:grid;grid-template-columns:64px 1fr;column-gap:18px;align-items:center}.feature-list span{grid-row:1/3;width:58px;height:58px;border:1px solid rgba(91,153,255,.22);border-radius:15px;display:grid;place-items:center;background:rgba(255,255,255,.04);font-size:28px;color:#73b7ff}.feature-list strong{color:#dff0ff}.feature-list p{margin:6px 0 0;color:#a8bdd7}.login-brand-panel small{color:#8ba4c0}.login-visual{position:relative;display:grid;place-items:center;min-width:0;background-image:radial-gradient(circle at center,rgba(31,124,255,.11),transparent 40%)}.floating-card{position:absolute;border:1px solid rgba(80,153,255,.16);background:rgba(5,27,60,.58);border-radius:18px;box-shadow:0 22px 55px rgba(0,0,0,.28);padding:22px;backdrop-filter:blur(8px)}.floating-card h3{margin:0 0 12px;color:#dcecff}.summary-card{width:330px;left:7%;top:22%}.summary-card .ring{width:120px;height:120px;border-radius:50%;display:grid;place-items:center;font-size:28px;font-weight:950;background:conic-gradient(#0f7dff 0 72%,#ff5466 72% 81%,rgba(255,255,255,.1) 81% 100%);margin:10px 0}.summary-card p{color:#9fb6d2;margin:0}.summary-card ul{position:absolute;right:20px;top:72px;display:grid;gap:12px;list-style:none;margin:0;padding:0;color:#bcd0e8}.summary-card b{color:#ff6978;font-size:20px}.line-card{width:320px;left:12%;bottom:18%}.line-card svg{width:100%;height:120px}.holo-shield{width:210px;height:210px;border-radius:50%;display:grid;place-items:center;font-size:74px;color:#3fa1ff;background:radial-gradient(circle,rgba(23,124,255,.45),rgba(23,124,255,.08) 38%,transparent 62%);box-shadow:0 0 80px rgba(26,121,255,.32)}.login-card{align-self:center;margin-right:70px;border:1px solid rgba(55,139,255,.55);border-radius:24px;background:rgba(2,18,43,.76);box-shadow:0 26px 70px rgba(0,0,0,.42),inset 0 0 0 1px rgba(255,255,255,.03);padding:28px 48px}.mode-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px;background:rgba(255,255,255,.05);border:1px solid rgba(91,153,255,.18);border-radius:15px;margin-bottom:18px}.mode-tabs button{height:42px;border:0;border-radius:11px;background:transparent;color:#b9cbe4;font-weight:900;cursor:pointer}.mode-tabs button.active{background:linear-gradient(180deg,#2189ff,#075dff);color:white;box-shadow:0 10px 24px rgba(13,94,255,.26)}.role-selector{width:330px;margin:0 auto 24px;border:1px solid rgba(70,143,255,.42);border-radius:14px;background:rgba(10,42,91,.65);display:grid;grid-template-columns:42px 1fr;align-items:center;padding:0 12px}.role-selector select{height:50px;background:transparent;border:0;color:#d9ecff;font-weight:850;outline:0}.role-selector option{color:#0f2543}.login-icon{width:78px;height:78px;border:3px solid #1281ff;border-radius:24px 24px 38px 38px;margin:0 auto 18px;display:grid;place-items:center;font-size:36px;color:#56adff;background:rgba(20,113,255,.12)}.login-card h2{text-align:center;font-size:34px;margin:0 0 8px;color:#fff}.login-card>p{text-align:center;color:#aebfd7;line-height:1.45;margin:0 0 22px}.login-card label{display:block;margin:12px 0 7px;color:#d9e8fb;font-weight:800}.split-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}.input-wrap{height:54px;border:1px solid rgba(175,205,255,.18);border-radius:12px;background:rgba(1,14,33,.5);display:grid;grid-template-columns:46px 1fr 46px;align-items:center}.input-wrap span{text-align:center;color:#7fb7ff}.input-wrap input{background:transparent;border:0;color:#eaf4ff;outline:0;font-size:15px}.input-wrap input::placeholder{color:#7890ad}.input-wrap button{background:transparent;border:0;color:#9fb6d2}.login-row{display:flex;align-items:center;justify-content:space-between;margin:16px 0}.remember{margin:0!important;font-weight:700!important;color:#d9e8fb!important}.remember input{accent-color:#0b72ff}.link{background:transparent;border:0;color:#2598ff;font-weight:850}.login-btn{width:100%;height:58px;border:0;border-radius:12px;background:linear-gradient(180deg,#2189ff,#075dff);color:#fff;font-size:18px;font-weight:950;box-shadow:0 16px 32px rgba(13,94,255,.34);cursor:pointer}.login-btn:disabled{opacity:.65}.error{color:#ff6978!important;text-align:center!important;font-weight:900!important;margin:12px 0 0!important}.success{color:#33e8a2!important;text-align:center!important;font-weight:900!important;margin:12px 0 0!important}.secure-line{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px;color:#9fb6d2;margin:22px 0}.secure-line span{height:1px;background:rgba(255,255,255,.12)}.card-foot{display:flex;justify-content:space-between;gap:14px;align-items:center;background:rgba(255,255,255,.03);border-radius:12px;padding:14px;color:#8ea7c4;font-size:12px}.card-foot b{border:1px solid rgba(255,255,255,.12);padding:7px 10px;border-radius:10px;color:#aabdd4}.demo{text-align:center!important;font-size:12px!important;margin:12px 0 0!important;color:#8299b7!important}@media(max-width:1250px){.login-cyber{grid-template-columns:360px 1fr}.login-visual{display:none}.login-card{margin:24px}}@media(max-width:860px){.login-cyber{grid-template-columns:1fr}.login-brand-panel{display:none}.login-card{margin:20px;padding:24px}.role-selector{width:100%}.split-fields{grid-template-columns:1fr}}
  `]
})
export class LoginComponent {
  mode: AuthMode = 'LOGIN';
  profile: LoginProfile = 'ADMIN';
  email = 'admin@colegio.edu.pe';
  password = 'Admin123*';
  confirmPassword = '';
  firstName = '';
  lastName = '';
  loading = false;
  error = '';
  success = '';
  showPassword = false;

  constructor(private auth: AuthService, private router: Router) {}

  switchMode(mode: AuthMode): void {
    this.mode = mode;
    this.error = '';
    this.success = '';
    if (mode === 'LOGIN') {
      this.applyProfile();
    } else {
      this.email = '';
      this.password = '';
      this.confirmPassword = '';
      this.firstName = '';
      this.lastName = '';
    }
  }

  applyProfile(): void {
    this.error = '';
    this.success = '';
    if (this.mode === 'LOGIN') {
      if (this.profile === 'DIRECTOR') {
        this.email = 'director@colegio.edu.pe';
        this.password = 'Director123*';
      } else {
        this.email = 'admin@colegio.edu.pe';
        this.password = 'Admin123*';
      }
    }
  }

  submitLogin(): void {
    this.loading = true;
    this.error = '';
    this.success = '';

    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigateByUrl(this.auth.isDirector() ? '/director-dashboard' : '/dashboard');
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.status === 0
          ? 'No se pudo conectar al backend. Revise que Spring Boot esté activo en el puerto 8080.'
          : 'Credenciales incorrectas. El intento fue registrado en Intentos Fallidos y no se inició sesión.';
      }
    });
  }

  submitRegister(): void {
    this.error = '';
    this.success = '';
    const fullName = `${this.firstName.trim()} ${this.lastName.trim()}`.trim();

    if (!this.firstName.trim() || !this.lastName.trim()) {
      this.error = 'Ingrese nombres y apellidos.';
      return;
    }
    if (!this.email.trim()) {
      this.error = 'Ingrese el correo institucional.';
      return;
    }
    if (this.password.length < 8) {
      this.error = 'La contraseña debe tener mínimo 8 caracteres.';
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    this.loading = true;
    this.auth.register({
      name: fullName,
      email: this.email.trim(),
      password: this.password,
      role: this.profile
    }).subscribe({
      next: () => {
        this.loading = false;
        this.success = `Cuenta creada para ${fullName}.`;
        this.router.navigateByUrl(this.auth.isDirector() ? '/director-dashboard' : '/dashboard');
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.status === 409
          ? 'Ese correo ya está registrado. Use otro correo o inicie sesión.'
          : (err?.status === 0
            ? 'No se pudo conectar al backend. Revise que Spring Boot esté activo en el puerto 8080.'
            : (err?.error?.message || 'No se pudo crear la cuenta. Revise los datos o reinicie el backend.'));
      }
    });
  }
}
