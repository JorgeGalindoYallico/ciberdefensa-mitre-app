import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

type MitreTab = 'matrix' | 'techniques' | 'groups' | 'software' | 'procedures';

@Component({selector:'app-mitre',standalone:true,imports:[CommonModule],template:`
<div class="page">
  <div class="page-title"><div><h1>MITRE ATT&amp;CK</h1><p>Visualización de tácticas y técnicas utilizadas por adversarios detectadas en el sistema.</p></div></div>

  <div class="tabs mitre-tabs">
    <button class="tab" [class.active]="activeTab==='matrix'" (click)="setTab('matrix')">Vista de Matriz</button>
    <button class="tab" [class.active]="activeTab==='techniques'" (click)="setTab('techniques')">Técnicas Detectadas</button>
    <button class="tab" [class.active]="activeTab==='groups'" (click)="setTab('groups')">Grupos de Técnicas</button>
    <button class="tab" [class.active]="activeTab==='software'" (click)="setTab('software')">Software</button>
    <button class="tab" [class.active]="activeTab==='procedures'" (click)="setTab('procedures')">Procedimientos</button>
  </div>

  <div class="filters" style="grid-template-columns:1.3fr 2fr 1.4fr auto">
    <div class="filter-field"><label>Filtrar por Táctica</label><select><option>Todas</option><option>Acceso Inicial</option><option>Exfiltración</option><option>Recolección</option></select></div>
    <div class="filter-field"><label>Nivel de Riesgo</label><div class="filter-actions"><span class="chip risk-critical">■ Crítico</span><span class="chip risk-high">■ Alto</span><span class="chip risk-medium">■ Medio</span></div></div>
    <div class="filter-field"><label>Periodo</label><input class="input" value="01/05/2025  -  07/05/2025"></div>
    <button class="btn outline" (click)="exportView()">⇩ Exportar</button>
  </div>

  <ng-container [ngSwitch]="activeTab">
    <section *ngSwitchCase="'matrix'" class="grid" style="grid-template-columns:1fr 310px">
      <div class="card">
        <h3>Matriz MITRE ATT&amp;CK ⓘ</h3>
        <div class="matrix">
          <div class="tactic" *ngFor="let col of matrix"><h4>{{col.name}}</h4><small>{{col.count}} técnicas</small><div class="tech-card" *ngFor="let t of col.items" (click)="selectTechnique(t)"><span class="risk" [style.background]="t.color"></span><strong>{{t.name}}</strong><span>{{t.id}}</span></div><small>{{col.detected}}</small></div>
        </div>
      </div>
      <ng-container *ngTemplateOutlet="sidePanel"></ng-container>
    </section>

    <section *ngSwitchCase="'techniques'" class="grid" style="grid-template-columns:1fr 310px">
      <div class="table-card">
        <h3>Técnicas detectadas en eventos recientes</h3>
        <div class="table-wrap"><table><thead><tr><th>ID</th><th>Técnica</th><th>Táctica</th><th>Riesgo</th><th>Eventos</th><th>Última detección</th><th>Acción</th></tr></thead><tbody>
          <tr *ngFor="let t of recent" (click)="selectTechnique(t)"><td>{{t.id}}</td><td>{{t.name}}</td><td>{{t.tactic}}</td><td><span class="badge" [ngClass]="t.cls">{{t.risk}}</span></td><td>{{t.events}}</td><td>{{t.last}}</td><td><button class="btn icon" (click)="$event.stopPropagation(); selectTechnique(t)">◉</button></td></tr>
        </tbody></table></div>
      </div>
      <ng-container *ngTemplateOutlet="sidePanel"></ng-container>
    </section>

    <section *ngSwitchCase="'groups'" class="card">
      <h3>Grupos de técnicas por fase de ataque</h3>
      <div class="mitre-grid">
        <article class="mitre-info-card" *ngFor="let g of techniqueGroups">
          <span class="mini-icon">{{g.icon}}</span><h4>{{g.name}}</h4><p>{{g.description}}</p>
          <div class="tag-row"><span *ngFor="let t of g.techniques">{{t}}</span></div>
        </article>
      </div>
    </section>

    <section *ngSwitchCase="'software'" class="table-card">
      <h3>Software y herramientas relacionadas</h3>
      <div class="table-wrap"><table><thead><tr><th>Software / Herramienta</th><th>Uso observado</th><th>Técnicas MITRE</th><th>Riesgo</th><th>Acción recomendada</th></tr></thead><tbody>
        <tr *ngFor="let s of software"><td><strong>{{s.name}}</strong></td><td>{{s.use}}</td><td><span class="mitre-chip" *ngFor="let t of s.techniques">{{t}}</span></td><td><span class="badge" [ngClass]="s.cls">{{s.risk}}</span></td><td>{{s.action}}</td></tr>
      </tbody></table></div>
    </section>

    <section *ngSwitchCase="'procedures'" class="table-card">
      <h3>Procedimientos de respuesta asociados</h3>
      <div class="table-wrap"><table><thead><tr><th>Procedimiento</th><th>Cuándo aplicarlo</th><th>Responsable</th><th>Resultado esperado</th></tr></thead><tbody>
        <tr *ngFor="let p of procedures"><td><strong>{{p.name}}</strong></td><td>{{p.when}}</td><td>{{p.owner}}</td><td>{{p.result}}</td></tr>
      </tbody></table></div>
    </section>
  </ng-container>

  <ng-template #sidePanel>
    <div class="side-panel">
      <div class="card"><h3>Detalle de Técnica Seleccionada</h3><div style="display:flex;justify-content:space-between"><strong style="color:var(--blue)">{{selected.id}} - {{selected.name}}</strong><span class="badge" [ngClass]="selected.cls">{{selected.risk}}</span></div><p><strong>Táctica</strong><br/>{{selected.tactic}}</p><p><strong>Descripción</strong><br/>{{selected.description}}</p><div class="detail-list"><div><span>Eventos Relacionados</span><strong>{{selected.events}}</strong></div><div><span>Primera Detección</span><strong>06/05/2025 22:15:43</strong></div><div><span>Última Detección</span><strong>{{selected.last}}</strong></div></div><button class="btn outline" style="width:100%;margin-top:14px" (click)="setTab('techniques')">Ver Eventos Relacionados ↗</button></div>
      <div class="card"><h3>Tendencia de Detecciones</h3><svg class="line-chart" viewBox="0 0 280 140" preserveAspectRatio="none"><g stroke="#e6edf6"><path d="M20 20H260M20 60H260M20 100H260"/></g><polyline fill="none" stroke="#0b5cff" stroke-width="3" points="20,115 55,90 88,86 120,72 150,50 180,35 215,85 260,70"/><g fill="#0b5cff"><circle cx="20" cy="115" r="3"/><circle cx="55" cy="90" r="3"/><circle cx="88" cy="86" r="3"/><circle cx="120" cy="72" r="3"/><circle cx="150" cy="50" r="3"/><circle cx="180" cy="35" r="3"/><circle cx="215" cy="85" r="3"/><circle cx="260" cy="70" r="3"/></g></svg></div>
      <div class="card"><h3>Distribución por Nivel de Riesgo</h3><div class="donut" style="width:160px;height:160px;background:conic-gradient(#ff3b42 0 22%,#ff7a1a 22% 63%,#f6b800 63% 100%)"><div class="donut-center">92<span>Total</span></div></div><div class="legend" style="margin-top:12px"><div class="legend-row"><span class="mini-dot" style="background:#ff3b42"></span><span>Crítico</span><strong>20 (22%)</strong></div><div class="legend-row"><span class="mini-dot" style="background:#ff7a1a"></span><span>Alto</span><strong>38 (41%)</strong></div><div class="legend-row"><span class="mini-dot" style="background:#f6b800"></span><span>Medio</span><strong>34 (37%)</strong></div></div><p class="subtle" style="font-size:11px">Fuente: MITRE ATT&amp;CK | Datos del sistema</p></div>
    </div>
  </ng-template>
</div>`, styles:[`
  .mitre-tabs .tab{border:0;background:transparent;cursor:pointer}.mitre-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.mitre-info-card{border:1px solid var(--line);border-radius:16px;background:#fff;padding:16px;box-shadow:0 10px 24px rgba(15,35,70,.05)}.mitre-info-card h4{margin:8px 0}.mitre-info-card p{color:#415a78;line-height:1.45}.mini-icon{width:42px;height:42px;border-radius:12px;background:#eef6ff;color:#0b5cff;display:grid;place-items:center;font-size:22px}.tag-row{display:flex;gap:8px;flex-wrap:wrap}.tag-row span,.mitre-chip{display:inline-flex;margin:2px;border-radius:999px;background:#edf4ff;color:#0b5cff;border:1px solid #cfe0ff;padding:5px 9px;font-weight:900;font-size:12px}.tech-card{cursor:pointer}.tech-card:hover{box-shadow:0 8px 18px rgba(11,92,255,.12)}@media(max-width:1000px){.mitre-grid{grid-template-columns:1fr}}
`]})
export class MitreComponent{
  activeTab: MitreTab = 'matrix';
  selected:any = {id:'T1110',name:'Brute Force',tactic:'Acceso Inicial',risk:'Crítico',cls:'critico',events:8,last:'07/05/2025 10:24:15',description:'El adversario intenta obtener acceso a cuentas válidas adivinando contraseñas.'};
  setTab(tab: MitreTab){ this.activeTab = tab; }
  exportView(){ alert('Vista MITRE preparada para exportación.'); }
  selectTechnique(t:any){ this.selected = {description:this.descriptionFor(t.id), events:t.events || 5, last:t.last || '07/05/2025 10:24:15', risk:t.risk || 'Alto', cls:t.cls || 'alto', tactic:t.tactic || this.tacticFor(t.id), ...t}; }
  tacticFor(id:string){ if(id==='T1567') return 'Exfiltración'; if(id==='T1119') return 'Recolección'; if(id==='T1110'||id==='T1078') return 'Acceso Inicial'; return 'Ejecución'; }
  descriptionFor(id:string){ return ({T1110:'Intentos repetidos para obtener acceso a cuentas válidas mediante contraseñas incorrectas.', T1567:'Transferencia de datos hacia servicios web externos no autorizados.', T1119:'Recolección automatizada o masiva de archivos antes de una posible filtración.', T1078:'Uso de cuentas válidas para mantener acceso o evadir controles.', T1059:'Ejecución de comandos o scripts para automatizar acciones maliciosas.'} as any)[id] || 'Técnica detectada por reglas de monitoreo y correlación preventiva.'; }
  matrix=[{name:'Reconocimiento',count:2,detected:'2 / 10 detectadas',items:[{name:'Active Scanning',id:'T1595',color:'#ff7a1a'},{name:'Gather Victim Info',id:'T1592',color:'#f6b800'}]},{name:'Acceso Inicial',count:3,detected:'3 / 9 detectadas',items:[{name:'Brute Force',id:'T1110',color:'#ff3b42'},{name:'Valid Accounts',id:'T1078',color:'#ffdcc0'},{name:'Phishing',id:'T1566',color:'#ff7a1a'}]},{name:'Ejecución',count:4,detected:'4 / 10 detectadas',items:[{name:'Command and Scripting Interpreter',id:'T1059',color:'#ff3b42'},{name:'PowerShell',id:'T1059.001',color:'#ff7a1a'},{name:'User Execution',id:'T1204',color:'#f6b800'}]},{name:'Persistencia',count:2,detected:'2 / 9 detectadas',items:[{name:'Registry Run Keys / Startup Folder',id:'T1547',color:'#ff7a1a'},{name:'Valid Accounts',id:'T1078',color:'#f6b800'}]},{name:'Defensa Evasión',count:3,detected:'3 / 16 detectadas',items:[{name:'Obfuscated Files or Information',id:'T1027',color:'#ff7a1a'},{name:'Disable Security Tools',id:'T1562',color:'#f6b800'},{name:'Modify Registry',id:'T1112',color:'#f6b800'}]},{name:'Descubrimiento',count:2,detected:'2 / 9 detectadas',items:[{name:'System Time Discovery',id:'T1124',color:'#f0eadb'},{name:'Network Service Discovery',id:'T1046',color:'#f6b800'}]}];
  recent=[{id:'T1110',name:'Brute Force',tactic:'Acceso Inicial',risk:'Crítico',cls:'critico',events:8,last:'07/05/2025 10:24:15'},{id:'T1567',name:'Exfiltration Over Web Service',tactic:'Exfiltración',risk:'Crítico',cls:'critico',events:7,last:'07/05/2025 10:18:22'},{id:'T1119',name:'Automated Collection',tactic:'Recolección',risk:'Alto',cls:'alto',events:6,last:'07/05/2025 10:02:51'},{id:'T1059.001',name:'PowerShell',tactic:'Ejecución',risk:'Alto',cls:'alto',events:5,last:'07/05/2025 09:58:33'},{id:'T1595',name:'Active Scanning',tactic:'Reconocimiento',risk:'Alto',cls:'alto',events:4,last:'07/05/2025 09:45:12'},{id:'T1078',name:'Valid Accounts',tactic:'Acceso Inicial',risk:'Medio',cls:'medio',events:6,last:'07/05/2025 08:17:09'}];
  techniqueGroups=[{icon:'🔐',name:'Acceso a credenciales',description:'Agrupa intentos fallidos, fuerza bruta y uso de cuentas válidas.',techniques:['T1110','T1078']},{icon:'📁',name:'Recolección de información',description:'Relaciona lectura masiva de archivos y recopilación previa a una fuga.',techniques:['T1119','T1005']},{icon:'🌐',name:'Salida de datos',description:'Detecta transferencias hacia servicios externos y canales no autorizados.',techniques:['T1567','T1041']},{icon:'⚙️',name:'Ejecución y scripts',description:'Analiza comandos, PowerShell y scripts usados para automatizar el ataque.',techniques:['T1059','T1204']}];
  software=[{name:'PowerShell',use:'Automatización de comandos sospechosos',techniques:['T1059.001'],risk:'Alto',cls:'alto',action:'Restringir scripts no firmados y revisar historial.'},{name:'Navegador / servicio externo',use:'Carga o transferencia de archivos hacia web externa',techniques:['T1567'],risk:'Crítico',cls:'critico',action:'Bloquear dominio y revisar firewall.'},{name:'Cliente VPN',use:'Acceso válido desde IP no habitual',techniques:['T1078'],risk:'Alto',cls:'alto',action:'Validar sesión, MFA y permisos.'}];
  procedures=[{name:'Bloqueo preventivo de conexión externa',when:'Evento NETWORK con T1567 o puntaje mayor a 90',owner:'Administrador TI',result:'Corte temporal del canal de posible exfiltración.'},{name:'Revisión de credenciales comprometidas',when:'Intentos fallidos repetidos o T1110',owner:'Administrador TI',result:'Cambio de contraseña, MFA y bloqueo de IP sospechosa.'},{name:'Auditoría de archivos sensibles',when:'Lectura masiva o T1119',owner:'Equipo TI / Responsable académico',result:'Validar si hubo acceso no autorizado a datos de estudiantes.'},{name:'Reporte ejecutivo',when:'Evento crítico confirmado',owner:'Administrador TI',result:'Director recibe resumen claro y acciones tomadas.'}];
}
