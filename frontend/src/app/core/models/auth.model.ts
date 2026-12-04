export type UserRole =
  | 'USUARIO_REGISTRADO'
  | 'REPRESENTANTE_DE_SEDE'
  | 'ADMINISTRADOR_GENERAL';

export interface AuthUser {
  idUsuario: number;
  nombre: string;
  correo: string;
  rol: UserRole;
  idSede?: number | null;
  sedeNombre?: string | null;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  usuario: AuthUser;
}

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

export interface RegisterRequest {
  nombre: string;
  correo: string;
  contrasena: string;
  confirmarContrasena?: string;
  aceptaPolitica: boolean;
}
