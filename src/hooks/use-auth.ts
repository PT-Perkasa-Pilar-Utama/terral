export type AuthUser = {
  id: string;
};

export type Auth = {
  user: AuthUser | null;
};

export function useAuth(): Auth {
  return { user: { id: "00000000-0000-0000-0000-000000000000" } };
}
