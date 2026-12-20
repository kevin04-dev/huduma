import React from "react";

interface Props {
  children: React.ReactNode;
  /** Shown instead of the children while the fallback is active. */
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string | null;
}

/**
 * Keeps the NLP / inference inspector usable when the WebGL 3D hall fails to
 * initialise (unsupported browser, driver crash, context loss on some GPUs).
 * React error boundaries must be class components — this is the only one.
 */
export class SceneErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: null };
  }

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message:
        error instanceof Error
          ? error.message
          : String(error ?? "Unknown error"),
    };
  }

  componentDidCatch(error: unknown): void {
    console.error("HudumaScene3D failed to render:", error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-slate-950 p-8 text-center">
            <p className="font-display text-lg font-semibold text-slate-100">
              3D Service Hall unavailable
            </p>
            <p className="max-w-md text-sm text-slate-400">
              The 3D hall could not start ({this.state.message}). The bilingual
              NLP engine, eligibility reasoning and the explainability inspector
              still work — try a WebGL2-capable browser (Chrome, Edge, Firefox)
              or reload the page.
            </p>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
