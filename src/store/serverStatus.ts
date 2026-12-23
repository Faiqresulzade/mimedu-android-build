import { create } from 'zustand';

interface ServerStatusState {
  /** Hazırda neçə sorğu "yavaş" həddini keçib cavab gözləyir. */
  slowRequests: number;
  slowStarted: () => void;
  slowFinished: () => void;
}

/** Render soyuq başlanğıcı zamanı "Server oyanır..." göstəricisi üçün. */
export const useServerStatus = create<ServerStatusState>(set => ({
  slowRequests: 0,
  slowStarted: () => set(state => ({ slowRequests: state.slowRequests + 1 })),
  slowFinished: () =>
    set(state => ({ slowRequests: Math.max(0, state.slowRequests - 1) })),
}));
