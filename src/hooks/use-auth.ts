type Auth = {
  user: {
    id: string;
  };
};

export function useAuth(): Auth {
  return {
    user: {
      id: "00000000-0000-0000-0000-000000000000",
    },
  };
}
