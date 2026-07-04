import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { LayoutComponent } from './layout/layout.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { EventsComponent } from './pages/events/events.component';
import { AlertsComponent } from './pages/alerts/alerts.component';
import { MitreComponent } from './pages/mitre/mitre.component';
import { AuthLogsComponent } from './pages/auth-logs/auth-logs.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { NotificationsComponent } from './pages/notifications/notifications.component';
import { NotificationChatComponent } from './pages/notification-chat/notification-chat.component';
import { PreventiveRiskComponent } from './pages/preventive-risk/preventive-risk.component';
import { CorrelationComponent } from './pages/correlation/correlation.component';
import { DirectorDashboardComponent } from './pages/director-dashboard/director-dashboard.component';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '', component: LayoutComponent, canActivate: [authGuard], children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'director-dashboard', component: DirectorDashboardComponent },
      { path: 'director-summary', component: DirectorDashboardComponent },
      { path: 'director-recommendations', component: DirectorDashboardComponent },
      { path: 'director-history', component: NotificationsComponent },
      { path: 'director-settings', component: NotificationsComponent },
      { path: 'events', component: EventsComponent },
      { path: 'alerts', component: AlertsComponent },
      { path: 'mitre', component: MitreComponent },
      { path: 'auth-logs', component: AuthLogsComponent },
      { path: 'reports', component: ReportsComponent },
      { path: 'notifications', component: NotificationsComponent },
      { path: 'chat-alertas', component: NotificationChatComponent },
      { path: 'riesgo-preventivo', component: PreventiveRiskComponent },
      { path: 'correlacion-preventiva', component: CorrelationComponent },
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
