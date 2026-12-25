import { toast } from "sonner";

// The API runs on a free server that falls asleep after 15 minutes without visitors. The next request wakes
// it up, which takes half a minute or more. Now and then Render even refuses to wake it for a few minutes
// and answers "429 Too Many Requests" itself. So while the server may be asleep, requests get more time,
// and the ones that were turned away are sent again.

const ASLEEP_AFTER_MS = 14 * 60 * 1000; // a little early: better to wait too long than to give up too soon
const WAKE_TIMEOUT_MS = 90 * 1000;
const KEEP_TRYING_MS = 3 * 60 * 1000;
const RETRY_DELAYS_MS = [3000, 5000, 8000, 12000, 20000]; // the last one repeats
const TOAST_AFTER_MS = 5000;
const TOAST_ID = "server-waking";

// Our API answers everything with JSON that has `success`. Any other answer was given in its place, by
// Render or Vercel (or by Vite in development), because Express didn't answer.
export const isApiAnswer = (response) => typeof response?.data?.success === "boolean";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Requests sent with `background: true` are ones nobody is waiting for: they never show the toast.
export const handleSleepingServer = (api) => {
  let answeredAt = 0; // when the API last answered this tab
  let toastShown = false;

  const mayBeAsleep = () => Date.now() - answeredAt > ASLEEP_AFTER_MS;

  const showToast = () => {
    if (!mayBeAsleep()) return; // another request got an answer meanwhile, so it's awake
    toastShown = true;
    toast.loading("Waking up the server…", {
      id: TOAST_ID,
      description: "It sleeps when nobody is using CampusSwap. This can take up to a minute.",
    });
  };

  const hideToast = () => {
    if (toastShown) toast.dismiss(TOAST_ID);
    toastShown = false;
  };

  const answered = () => {
    answeredAt = Date.now();
    hideToast();
  };

  const canSendAgain = ({ config, response, code }) => {
    // Awake but broken: say so at once instead of trying for minutes.
    if (!config || !mayBeAsleep() || Date.now() - config.firstSentAt > KEEP_TRYING_MS) return false;
    // Turned away before it reached our API, so nothing has happened yet: safe for any request.
    if (response?.status === 429) return true;
    // These may have reached it, so only repeat a request that doesn't change anything.
    const noAnswer = [502, 503, 504].includes(response?.status) || code === "ECONNABORTED";
    return config.method === "get" && noAnswer;
  };

  api.interceptors.request.use((config) => {
    config.firstSentAt ??= Date.now();
    if (mayBeAsleep()) {
      config.timeout = Math.max(config.timeout, WAKE_TIMEOUT_MS);
      if (!config.background) config.toastTimer ??= setTimeout(showToast, TOAST_AFTER_MS);
    }
    return config;
  });

  api.interceptors.response.use(
    (response) => {
      clearTimeout(response.config.toastTimer);
      answered();
      return response;
    },
    async (error) => {
      const { config, response } = error;

      if (isApiAnswer(response)) {
        answered();
      } else if (canSendAgain(error)) {
        const attempt = config.attempt ?? 0;
        await wait(RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]);
        return api.request({ ...config, attempt: attempt + 1 });
      }

      clearTimeout(config?.toastTimer);
      hideToast();
      throw error;
    },
  );
};
