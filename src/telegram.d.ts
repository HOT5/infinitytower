declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        ready(): void;
        expand(): void;
        onEvent(event: string, cb: () => void): void;
        offEvent(event: string, cb: () => void): void;
        viewportHeight: number;
        viewportStableHeight: number;
      };
    };
  }
}

export {};
