import { useEffect } from 'react';
import { Platform } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { network } from '@/data/network';
import type { Place } from '@/engine/types';
import { color } from '@/theme';

/**
 * A line map drawn from the real coordinates in src/data. Thin lines are the trains, flights, buses
 * and taxis, and the chosen route draws itself on top.
 */

const WIDTH = 360;
const PAD = { x: 26, top: 30, bottom: 26 };

const lons = network.places.map(({ lon }) => lon);
const lats = network.places.map(({ lat }) => lat);
const [west, east] = [Math.min(...lons), Math.max(...lons)];
const [south, north] = [Math.min(...lats), Math.max(...lats)];
/** A degree of longitude is shorter than a degree of latitude this far from the equator. */
const squeeze = Math.cos((((north + south) / 2) * Math.PI) / 180);
const scale = (WIDTH - 2 * PAD.x) / ((east - west) * squeeze);
const HEIGHT = (north - south) * scale + PAD.top + PAD.bottom;

export const MAP_RATIO = WIDTH / HEIGHT;

const toPoint = ({ lon, lat }: Place) => ({
  x: PAD.x + (lon - west) * squeeze * scale,
  y: PAD.top + (north - lat) * scale,
});

const points = new Map(network.places.map((place) => [place.id, toPoint(place)]));

/** Every connected pair once, as one path. Cars go from anywhere to anywhere, so they are left out. */
const networkPath = [
  ...new Set(
    network.connections
      .filter(({ mode }) => mode !== 'car')
      .map(({ from, to }) => [from, to].sort().join('|')),
  ),
]
  .map((pair) => {
    const [a, b] = pair.split('|').map((id) => points.get(id)!);
    return `M${a.x} ${a.y}L${b.x} ${b.y}`;
  })
  .join('');

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const FONT = Platform.select({
  android: 'Inter_500Medium',
  ios: 'System',
  default: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
});

export function RouteMap({ stops }: { stops: readonly Place[] }) {
  // The key restarts the drawing when the route changes.
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      accessibilityRole="image"
      accessibilityLabel={`Map: ${stops.map(({ name }) => name).join(' to ')}`}
    >
      <Path d={networkPath} stroke={color.line} strokeWidth={0.75} fill="none" />
      {network.places.map(({ id }) => (
        <Circle key={id} cx={points.get(id)!.x} cy={points.get(id)!.y} r={2} fill="#B9C2BD" />
      ))}
      {stops.length > 1 && <DrawnRoute key={stops.map(({ id }) => id).join()} stops={stops} />}
    </Svg>
  );
}

function DrawnRoute({ stops }: { stops: readonly Place[] }) {
  const line = stops.map(toPoint);
  const lengths = line.map(({ x, y }, i) =>
    i === 0 ? 0 : Math.hypot(x - line[i - 1].x, y - line[i - 1].y),
  );
  const total = lengths.reduce((sum, length) => sum + length, 0);
  /** Where each stop is on the line, from 0 to 1. */
  const marks = lengths.map((_, i) => lengths.slice(0, i + 1).reduce((a, b) => a + b, 0) / total);

  const drawn = useSharedValue(0);
  useEffect(() => {
    drawn.set(
      withDelay(150, withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) })),
    );
  }, [drawn]);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: total * (1 - drawn.get()) }));
  const dotProps = useAnimatedProps(() => {
    const at = drawn.get();
    let i = 1;
    while (i < marks.length - 1 && marks[i] < at) i++;
    const part = (at - marks[i - 1]) / (marks[i] - marks[i - 1]);
    return {
      cx: line[i - 1].x + (line[i].x - line[i - 1].x) * part,
      cy: line[i - 1].y + (line[i].y - line[i - 1].y) * part,
    };
  });

  return (
    <G>
      <AnimatedPath
        d={`M${line.map(({ x, y }) => `${x} ${y}`).join('L')}`}
        stroke={color.green}
        strokeWidth={2.5}
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={[total, total]}
        animatedProps={lineProps}
      />
      {stops.map((place, i) => (
        <Stop key={place.id} place={place} at={marks[i]} drawn={drawn} />
      ))}
      <AnimatedCircle
        r={5}
        fill={color.yellow}
        stroke={color.ink}
        strokeWidth={1.5}
        animatedProps={dotProps}
      />
      {[stops[0], stops[stops.length - 1]].map((place) => (
        <PlaceName key={place.id} place={place} others={stops} />
      ))}
    </G>
  );
}

function Stop({ place, at, drawn }: { place: Place; at: number; drawn: SharedValue<number> }) {
  const { x, y } = toPoint(place);
  const props = useAnimatedProps(() => ({
    r: 4.5 * Math.min(1, Math.max(0, (drawn.get() - at) * 12 + (at === 0 ? 1 : 0))),
  }));
  return (
    <AnimatedCircle
      cx={x}
      cy={y}
      fill={color.paper}
      stroke={color.green}
      strokeWidth={2}
      animatedProps={props}
    />
  );
}

/** The name goes on the side away from the rest of the route, and stays inside the map. */
function PlaceName({ place, others }: { place: Place; others: readonly Place[] }) {
  const { x, y } = toPoint(place);
  const middle = others.map(toPoint).reduce((sum, point) => sum + point.y, 0) / others.length;
  const anchor = x < WIDTH * 0.25 ? 'start' : x > WIDTH * 0.75 ? 'end' : 'middle';
  const text = {
    x: anchor === 'start' ? x - 6 : anchor === 'end' ? x + 6 : x,
    y: y <= middle ? y - 13 : y + 22,
    textAnchor: anchor,
    fontFamily: FONT,
    fontSize: 13,
    fontWeight: '600',
  } as const;
  return (
    <G>
      {/* A white edge keeps the name readable on top of the thin lines. */}
      <SvgText {...text} fill={color.paper} stroke={color.paper} strokeWidth={5}>
        {place.name}
      </SvgText>
      <SvgText {...text} fill={color.ink}>
        {place.name}
      </SvgText>
    </G>
  );
}
