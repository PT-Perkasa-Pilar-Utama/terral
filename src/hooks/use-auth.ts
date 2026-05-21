type Auth = {
  user: {
    id: string;
    role: "fieldman_1" | "fieldman_2" | "super_admin";
  } | null;
};

export function useAuth(): Auth {
  return {
    user: {
      id: "00000000-0000-0000-0000-000000000000",
      role: "super_admin",
    },
  };
}
