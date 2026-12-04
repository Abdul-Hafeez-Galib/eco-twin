import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n/useI18n';

function Fallback() {
  const { t } = useI18n();
  return (
    <div role="alert" className="mx-auto mt-16 max-w-sm text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-bad/10 text-bad">
        <AlertTriangle className="size-7" />
      </span>
      <h1 className="mt-4 text-xl font-bold">{t('errorTitle')}</h1>
      <p className="mt-2 text-sm text-muted">{t('errorText')}</p>
      <button type="button" className="btn-primary mt-6" onClick={() => location.reload()}>
        <RotateCcw className="size-4" /> {t('errorReload')}
      </button>
    </div>
  );
}

/** Shows a friendly message instead of a blank screen if a page crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}
