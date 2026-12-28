export interface RegisterRequestDto {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResponseDto {
  userId: number;
  fullName: string;
  email: string;
  role: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface AuthUserDto {
  userId: number;
  fullName: string;
  email: string;
  role: string;
}

export interface LoginResponseDto {
  token: string;
  expiresAt: string;
  user: AuthUserDto;
}

export interface UserProfileDto {
  userId: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: string;
  createdAt: string;
}
