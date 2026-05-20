type Auth = {
  user: {
    id: string;
  };
};

// TODO(FE-S1-03): replace with real auth context blocked on FE-S1-03
export function useAuth(): Auth {
  return {
    user: {
      id: "00000000-0000-0000-0000-000000000000",
    },
  };
}
