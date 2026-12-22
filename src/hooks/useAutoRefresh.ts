import { useRouter } from "next/navigation";
import { useEffect } from "react";

const REFRESH_INTERVAL_MS = 30_000;

// Hakee sivun tiedot uudelleen, jotta muilla laitteilla lisätyt pelit näkyvät.
// Piilossa oleva välilehti päivittyy vasta, kun siihen palataan.
export const useAutoRefresh = () => {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const interval = setInterval(refresh, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
};
