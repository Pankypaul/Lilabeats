import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Typed HTTP wrapper around Angular HttpClient.
 * - Prefixes requests with the configured API base URL.
 * - Attaches the Supabase access token as a Bearer Authorization header.
 * - Uses our backend proxy (/api) so the YouTube API key never reaches the frontend.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiUrl.replace(/\/$/, '');

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService,
  ) {}

  async get<T>(path: string, params?: QueryParams): Promise<T> {
    const { headers, httpParams } = await this.buildOptions(params);
    return firstValueFrom(this.http.get<T>(this.url(path), { headers, params: httpParams })).catch(this.handleError);
  }

  async post<T>(path: string, body?: unknown, params?: QueryParams): Promise<T> {
    const { headers, httpParams } = await this.buildOptions(params);
    return firstValueFrom(this.http.post<T>(this.url(path), body ?? {}, { headers, params: httpParams })).catch(this.handleError);
  }

  async patch<T>(path: string, body?: unknown, params?: QueryParams): Promise<T> {
    const { headers, httpParams } = await this.buildOptions(params);
    return firstValueFrom(this.http.patch<T>(this.url(path), body ?? {}, { headers, params: httpParams })).catch(this.handleError);
  }

  async delete<T = void>(path: string, params?: QueryParams): Promise<T> {
    const { headers, httpParams } = await this.buildOptions(params);
    return firstValueFrom(this.http.delete<T>(this.url(path), { headers, params: httpParams })).catch(this.handleError);
  }

  private readonly handleError = (err: unknown): never => {
    if (err instanceof HttpErrorResponse) {
      const apiError = (err.error as { error?: string } | null)?.error;
      throw new Error(apiError || err.message || `HTTP ${err.status}`);
    }
    throw err;
  };

  private url(path: string): string {
    if (/^https?:\/\//i.test(path)) return path;
    const p = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}${p}`;
  }

  private async buildOptions(params?: QueryParams): Promise<{ headers: HttpHeaders; httpParams: HttpParams }> {
    const token = await this.auth.getAccessToken();
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    let httpParams = new HttpParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value === null || value === undefined || value === '') continue;
        httpParams = httpParams.set(key, String(value));
      }
    }

    return { headers, httpParams };
  }
}
