type Toast = {
  toast: {
    success: (msg: string) => void;
    error: (msg: string) => void;
  };
};

// TODO(FE-S1-03): replace with real toast implementation blocked on FE-S1-03
const toastContext = {
  success: (msg: string) => {
    console.log(msg);
  },
  error: (msg: string) => {
    console.error(msg);
  },
};

export function useToast(): Toast {
  return {
    toast: {
      success: (msg: string) => toastContext.success(msg),
      error: (msg: string) => toastContext.error(msg),
    },
  };
}
