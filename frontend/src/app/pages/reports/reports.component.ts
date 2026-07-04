import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({selector:'app-reports',standalone:true,imports:[CommonModule,FormsModule],template:`
<div class="page">
  <div class="page-title"><div><h1>Reportes de Seguridad</h1><p>Genere y administre reportes sobre eventos y alertas de seguridad.</p></div></div>
  <div class="card">
    <h3>Generar Nuevo Reporte</h3>
    <div class="filters" style="box-shadow:none;border:0;padding:0;grid-template-columns:1.4fr 1fr 1fr 1fr auto">
      <div class="filter-field"><label>Tipo de Reporte</label><select [(ngModel)]="reportType"><option>Seleccione un tipo</option><option>Resumen Ejecutivo</option><option>Eventos por Nivel de Riesgo</option><option>Alertas Críticas</option><option>Incidentes de Seguridad</option></select></div>
      <div class="filter-field"><label>Fecha desde</label><input class="input" type="date" value="2025-05-01"></div><div class="filter-field"><label>Fecha hasta</label><input class="input" type="date" value="2025-05-07"></div>
      <div class="filter-field"><label>Formato</label><select [(ngModel)]="format"><option>PDF</option><option>XLSX</option></select></div>
      <button class="btn" (click)="download()">▤ Generar Reporte</button>
    </div>
  </div>
  <div class="table-card">
    <h3>Reportes Generados</h3>
    <div class="table-wrap"><table><thead><tr><th>Nombre del Reporte</th><th>Tipo de Reporte</th><th>Rango de Fechas</th><th>Generado Por</th><th>Fecha de Generación</th><th>Formato</th><th>Acciones</th></tr></thead><tbody>
      <tr *ngFor="let r of reports"><td>{{r.name}}</td><td>{{r.type}}</td><td>{{r.range}}</td><td>Administrador TI</td><td>{{r.date}}</td><td><span class="badge" [ngClass]="r.format==='PDF'?'critico':'detectado'">{{r.format}}</span></td><td><button class="btn icon">⇩</button> <button class="btn icon">◉</button> <button class="btn icon">⌫</button></td></tr>
    </tbody></table></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><span class="subtle">Mostrando 1 a 5 de 15 reportes</span><div class="pagination"><span class="page-dot active">1</span><span class="page-dot">2</span><span class="page-dot">3</span><span class="page-dot">›</span></div></div>
  </div>
  <div class="notice"><strong>ⓘ</strong><span><strong>Información</strong><br/>Los reportes generados pueden descargarse, visualizarse o eliminarse según sea necesario.</span></div>
</div>`})
export class ReportsComponent{reportType='Seleccione un tipo';format='PDF';reports=[{name:'Reporte Semanal de Seguridad',type:'Resumen Ejecutivo',range:'01/05/2025 - 07/05/2025',date:'07/05/2025 10:30 AM',format:'PDF'},{name:'Eventos por Nivel de Riesgo',type:'Análisis Detallado',range:'24/04/2025 - 30/04/2025',date:'30/04/2025 09:15 AM',format:'PDF'},{name:'Alertas Críticas',type:'Alertas',range:'01/04/2025 - 30/04/2025',date:'30/04/2025 08:45 AM',format:'PDF'},{name:'Actividad de Usuarios',type:'Usuarios',range:'01/04/2025 - 30/04/2025',date:'30/04/2025 08:30 AM',format:'XLSX'},{name:'Incidentes de Seguridad',type:'Incidentes',range:'01/03/2025 - 31/03/2025',date:'31/03/2025 11:20 AM',format:'PDF'}];download(){const blob=new Blob([`Reporte: ${this.reportType}\nFormato: ${this.format}\nSistema: Ciberdefensa MITRE ATT&amp;CK`],{type:'text/plain'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`reporte_seguridad.${this.format==='PDF'?'txt':'csv'}`;a.click();URL.revokeObjectURL(url);}}
