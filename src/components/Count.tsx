import { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { Txt } from './Txt';

const MS = 520;

interface Props extends Omit<ComponentProps<typeof Txt>, 'children'> {
  value: number;
  format: (value: number) => string;
}

/** A number that counts to its new value when it changes, so the eye sees what a choice does. */
export function Count({ value, format, ...props }: Props) {
  const isStill = useReducedMotion();
  const [shown, setShown] = useState(value);
  const last = useRef(value);

  useEffect(() => {
    const from = last.current;
    if (from === value) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = isStill ? 1 : Math.min(1, Math.max(0, (now - start) / MS));
      last.current = value + (from - value) * (1 - part) ** 3;
      setShown(last.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, isStill]);

  return (
    <Txt accessibilityLabel={format(value)} {...props}>
      {format(shown)}
    </Txt>
  );
}
