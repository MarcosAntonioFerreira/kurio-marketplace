import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

type Notice = { title: string; message: string };
const NotificationContext = createContext<(notice: Notice) => void>(() => {});

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const notify = useCallback((next: Notice) => setNotice({ ...next }), []);
  const close = useCallback(() => setNotice(null), []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(close, 4000);
    return () => window.clearTimeout(timer);
  }, [notice, close]);

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      {createPortal(
        <div className="kurio-notification-region">
          <div role="status" aria-live="polite" aria-atomic="true">
            {notice && (
              <div className="kurio-notification">
                <span className="kurio-notification-icon" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <strong>{notice.title}</strong>
                  <p>{notice.message}</p>
                </div>
                <button
                  type="button"
                  className="kurio-icon-action"
                  aria-label="Fechar notificação"
                  onClick={close}
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  return useContext(NotificationContext);
}
