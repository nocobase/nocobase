import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CompositionEvent,
  type KeyboardEvent,
} from 'react';

/** What a search input spreads to show and collect the text. */
export interface SearchTextInputProps {
  readonly value: string;
  readonly onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly onCompositionEnd: (
    event: CompositionEvent<HTMLInputElement>,
  ) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * The text of a search box whose applied value lives in the URL. Typing applies 300 ms after it pauses, Enter and
 * emptying the box apply at once, and nothing applies in the middle of an IME composition. When the applied value
 * changes elsewhere, such as Back or a link, the box shows that value. Keep it above any layout switch, so typed text
 * survives the input being drawn again.
 */
export function useSearchText(
  applied: string,
  onApply: (text: string) => void,
): {
  readonly text: string;
  readonly inputProps: SearchTextInputProps;
  /** Empties the box, which applies like deleting its text. */
  readonly clear: () => void;
  /** Drops text that has not been applied yet, before something else changes the URL. */
  readonly discard: () => void;
} {
  const [text, setText] = useState(applied);
  const [seen, setSeen] = useState(applied);
  const [composing, setComposing] = useState(false);
  // The value on its way to the URL: when it arrives, whatever was typed since (a trailing space included) stays.
  const [sent, setSent] = useState<string | null>(null);
  if (applied !== seen) {
    setSeen(applied);
    setSent(null);
    if (applied !== sent) setText(applied);
  }
  const latestApply = useRef(onApply);
  useEffect(() => {
    latestApply.current = onApply;
  });
  const settled = text.trim();
  useEffect(() => {
    if (composing || settled === applied) return;
    const timer = setTimeout(
      () => {
        setSent(settled);
        latestApply.current(settled);
      },
      settled ? 300 : 0,
    );
    return () => clearTimeout(timer);
  }, [settled, applied, composing]);
  return {
    text,
    inputProps: {
      value: text,
      onChange: (event) => {
        setText(event.target.value);
        setComposing((event.nativeEvent as InputEvent).isComposing === true);
      },
      onCompositionEnd: (event) => {
        setText(event.currentTarget.value);
        setComposing(false);
      },
      onKeyDown: (event) => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (settled === applied) return;
        setSent(settled);
        onApply(settled);
      },
    },
    clear: () => {
      setText('');
      setComposing(false);
    },
    discard: () => setText(applied),
  };
}
