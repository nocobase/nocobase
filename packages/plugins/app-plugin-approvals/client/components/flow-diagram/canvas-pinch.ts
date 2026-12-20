/** Listen to desktop trackpad pinch gestures over the diagram. */
export function listenForCanvasPinch(
  canvas: HTMLElement,
  scaleBy: (factor: number) => void,
): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const options = { passive: false, signal };

  if ('GestureEvent' in window) {
    // Safari reports the cumulative scale since gesturestart.
    let previousScale = 1;
    canvas.addEventListener(
      'gesturestart',
      (event) => {
        previousScale = 1;
        event.preventDefault();
      },
      options,
    );
    canvas.addEventListener(
      'gesturechange',
      (event) => {
        const { scale } = event as Event & { scale: number };
        if (!(scale > 0)) return;
        event.preventDefault();
        scaleBy(scale / previousScale);
        previousScale = scale;
      },
      options,
    );
    canvas.addEventListener(
      'gestureend',
      (event) => event.preventDefault(),
      options,
    );
  } else {
    // Chromium and Firefox report pinch as a pixel wheel event with a synthetic
    // Ctrl modifier. Leave a real Ctrl+wheel shortcut to the browser.
    let controlHeld = false;
    const trackControl = (event: KeyboardEvent) => {
      controlHeld = event.ctrlKey;
    };
    window.addEventListener('keydown', trackControl, { capture: true, signal });
    window.addEventListener('keyup', trackControl, { capture: true, signal });
    window.addEventListener(
      'blur',
      () => {
        controlHeld = false;
      },
      { signal },
    );
    canvas.addEventListener(
      'wheel',
      (event) => {
        if (
          !event.ctrlKey ||
          controlHeld ||
          event.deltaMode !== 0 ||
          !event.deltaY
        )
          return;
        event.preventDefault();
        scaleBy(Math.exp(-event.deltaY / 100));
      },
      options,
    );
  }

  return () => controller.abort();
}
