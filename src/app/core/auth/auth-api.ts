import { Observable } from 'rxjs';

export interface Credentials {
  email: string;
  password: string;
}

export interface TokenGrant {
  accessToken: string;
  /** Lifetime in seconds. */
  expiresIn: number;
}

export interface AuthApi<Profile> {
  login(credentials: Credentials): Observable<TokenGrant>;
  refresh(): Observable<TokenGrant>;
  logout(): Observable<void>;
  profile(): Observable<Profile>;
}
