export interface SessionResponse {
  sessionId: string;
  userId: string;
  roles: string[];
  nickname: string;
  profileFileId: string | null;
  signupYear: number;
}
