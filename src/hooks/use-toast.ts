type Toast = {
  toast: {
    success: (msg: string) => void;
    error: (msg: string) => void;
  };
};

export function useToast(): Toast {
  return {
    toast: {
      success: (msg: string) => console.log("SUCCESS:", msg),
      error: (msg: string) => console.error("ERROR:", msg),
    },
  };
}
