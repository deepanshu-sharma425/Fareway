import { Link } from 'expo-router';
import type { LinkProps } from 'expo-router';

import { t } from '@/i18n';

import { useLook } from './Look';
import { textStyle } from './Txt';

/** A link in a line of its own, tall enough for a finger. */
export function TextLink({ style, children, ...props }: LinkProps) {
  const look = useLook();
  return (
    <Link
      style={[
        textStyle(look, { weight: 'semibold', tone: 'accent' }),
        { alignSelf: 'flex-start', paddingVertical: 12 },
        style,
      ]}
      {...props}
    >
      {typeof children === 'string' ? t(children) : children}
    </Link>
  );
}
