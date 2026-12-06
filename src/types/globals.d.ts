interface Window {
  installPrompt?: Event & { prompt: () => void };
}
interface Window {
  bootStep?: (step: string, pct: number, msg?: string) => void;
}
