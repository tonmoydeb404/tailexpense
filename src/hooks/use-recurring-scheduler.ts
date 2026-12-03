import { useEffect } from "react";
import { toast } from "sonner";
import { runRecurringScheduler } from "~/db/hooks/recurring-expense";

const INTERVAL_MS = 60 * 60 * 1000; // hourly

/** Applies due recurring expenses on mount, hourly, and when the tab regains focus. */
export const useRecurringScheduler = () => {
  useEffect(() => {
    let running = false;
    const run = async () => {
      if (running) return;
      running = true;
      try {
        const created = await runRecurringScheduler();
        if (created > 0) {
          toast.info(`${created} recurring transaction(s) added`);
        }
      } catch (e) {
        console.error("Recurring scheduler failed", e);
      } finally {
        running = false;
      }
    };

    run();
    const timer = setInterval(run, INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
};
