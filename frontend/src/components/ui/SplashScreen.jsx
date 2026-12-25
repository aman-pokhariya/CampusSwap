import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import Button from "./Button";
import { LogoMark } from "./Logo";

// The free server may be asleep (see api/sleepingServer.js), so a long wait explains itself.
const STAGES = [
  { after: 0, title: "Loading your campus…" },
  {
    after: 4000,
    title: "Waking up the server…",
    text: "It sleeps when nobody is using CampusSwap. This can take up to a minute.",
  },
  {
    after: 75000,
    title: "Still waking up the server…",
    text: "It's taking longer than usual. You can wait here or come back in a few minutes.",
  },
];

const FAILED = {
  title: "We can't reach the server",
  text: "Check your internet connection, or try again in a few minutes.",
};

// Shown while the app asks the server who is logged in. `failed`: it gave up, so offer another try.
export default function SplashScreen({ failed = false, onRetry }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (failed) return;
    const timers = STAGES.map(({ after }, i) => setTimeout(() => setStage(i), after));
    return () => timers.forEach(clearTimeout);
  }, [failed]);

  const { title, text } = failed ? FAILED : STAGES[stage];

  return (
    <div className="grid min-h-dvh place-items-center px-6" role="status" aria-live="polite">
      <div className="flex max-w-xs flex-col items-center gap-4 text-center">
        <LogoMark size="lg" className={failed ? "" : "animate-pulse"} />
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          {text && <p className="text-xs text-slate-500 dark:text-slate-400">{text}</p>}
        </div>
        {failed && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RotateCw className="size-4" aria-hidden /> Try again
          </Button>
        )}
      </div>
    </div>
  );
}
