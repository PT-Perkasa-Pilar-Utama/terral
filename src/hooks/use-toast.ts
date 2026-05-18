type Toast = {
  toast: {
    success: (msg: string) => void;
    error: (msg: string) => void;
  };
};

// TODO(FE-S1-03): replace with real toast implementation blocked on FE-S1-03
export function useToast(): Toast {
  return {
    toast: {
      success: (msg: string) => console.log("SUCCESS:", msg),
      error: (msg: string) => console.error("ERROR:", msg),
    },
  };
}
