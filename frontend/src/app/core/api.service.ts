import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  get<T>(path: string, params?: Record<string, any>): Observable<T> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') httpParams = httpParams.set(key, value);
      });
    }
    return this.http.get<T>(`${environment.apiUrl}${path}`, { params: httpParams });
  }

  post<T>(path: string, body: any): Observable<T> { return this.http.post<T>(`${environment.apiUrl}${path}`, body); }
  put<T>(path: string, body: any): Observable<T> { return this.http.put<T>(`${environment.apiUrl}${path}`, body); }
  patch<T>(path: string, body: any): Observable<T> { return this.http.patch<T>(`${environment.apiUrl}${path}`, body); }
  delete<T>(path: string): Observable<T> { return this.http.delete<T>(`${environment.apiUrl}${path}`); }

  download(path: string, filename: string): void {
    this.http.get(`${environment.apiUrl}${path}`, { responseType: 'blob' }).subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    });
  }
}
