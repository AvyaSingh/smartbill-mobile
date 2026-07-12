export type User = {
  userId: number;
  phone: string;
  fullName: string;
  email?: string | null;
  role: string;
  branchId: number;
  branchName: string;
  companyId: number;
  companyName: string;
  accessActive: boolean;
  accessState: string;
  permissions: string[];
};

export type AuthResponse = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
};

export type OtpRequestResponse = { developmentOtp?: string | null };
