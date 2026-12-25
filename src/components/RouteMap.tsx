import { useEffect, useMemo } from 'react';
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

type Point = { x: number; y: number };
type ToPoint = (place: Place) => Point;

/** The part of the world that a map shows. */
function getBounds(places: readonly Place[]) {
  const lons = places.map(({ lon }) => lon);
  const lats = places.map(({ lat }) => lat);
  const [west, east] = [Math.min(...lons), Math.max(...lons)];
  const [south, north] = [Math.min(...lats), Math.max(...lats)];
  /** A degree of longitude is shorter than a degree of latitude this far from the equator. */
  const squeeze = Math.cos((((north + south) / 2) * Math.PI) / 180);
  return { west, east, south, north, squeeze };
}

/** The first map is north India, where most places are. Its shape is the shape of every map. */
const NEAR = getBounds(network.places.filter(({ lat, entry }) => lat > 24 && !entry));
const INNER_WIDTH = WIDTH - 2 * PAD.x;
const INNER_HEIGHT =
  ((NEAR.north - NEAR.south) * INNER_WIDTH) / ((NEAR.east - NEAR.west) * NEAR.squeeze);
const HEIGHT = INNER_HEIGHT + PAD.top + PAD.bottom;

export const MAP_RATIO = WIDTH / HEIGHT;

const isNear = ({ lat, lon }: Place) =>
  lat >= NEAR.south && lat <= NEAR.north && lon >= NEAR.west && lon <= NEAR.east;

/** A route that leaves north India gets a map of its own, with the route in the middle. */
function getToPoint(stops: readonly Place[]): ToPoint {
  const { west, east, south, north, squeeze } = stops.every(isNear) ? NEAR : getBounds(stops);
  const [wide, high] = [(east - west) * squeeze, north - south];
  const scale = Math.min(INNER_WIDTH / Math.max(wide, 0.1), INNER_HEIGHT / Math.max(high, 0.1));
  const left = PAD.x + (INNER_WIDTH - wide * scale) / 2;
  const top = PAD.top + (INNER_HEIGHT - high * scale) / 2;
  return ({ lon, lat }) => ({
    x: left + (lon - west) * squeeze * scale,
    y: top + (north - lat) * scale,
  });
}

const isInside = ({ x, y }: Point) => x >= 0 && x <= WIDTH && y >= 0 && y <= HEIGHT;

/** Every connected pair once. Cars go from anywhere to anywhere, so they are left out. */
const PAIRS = [
  ...new Set(
    network.connections
      .filter(({ mode }) => mode !== 'car')
      .map(({ from, to }) => [from, to].sort().join('|')),
  ),
].map((pair) => pair.split('|'));

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const FONT = Platform.select({
  android: 'Inter_500Medium',
  ios: 'System',
  default: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
});

export function RouteMap({ stops }: { stops: readonly Place[] }) {
  const { toPoint, dots, lines } = useMemo(() => {
    const place = getToPoint(stops);
    const points = new Map(network.places.map((item) => [item.id, place(item)]));
    return {
      toPoint: place,
      dots: [...points].filter(([, point]) => isInside(point)),
      // A line to a place outside the map would stop at the edge, so it is left out.
      lines: PAIRS.map((pair) => pair.map((id) => points.get(id)!))
        .filter((pair) => pair.every(isInside))
        .map(([a, b]) => `M${a.x} ${a.y}L${b.x} ${b.y}`)
        .join(''),
    };
  }, [stops]);

  // The key restarts the drawing when the route changes.
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      accessibilityRole="image"
      accessibilityLabel={`Map: ${stops.map(({ name }) => name).join(' to ')}`}
    >
      <Path d={lines} stroke={color.line} strokeWidth={0.75} fill="none" />
      {dots.map(([id, { x, y }]) => (
        <Circle key={id} cx={x} cy={y} r={2} fill="#B9C2BD" />
      ))}
      {stops.length > 1 && (
        <DrawnRoute key={stops.map(({ id }) => id).join()} stops={stops} toPoint={toPoint} />
      )}
    </Svg>
  );
}

function DrawnRoute({ stops, toPoint }: { stops: readonly Place[]; toPoint: ToPoint }) {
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
        <Stop key={place.id} point={line[i]} at={marks[i]} drawn={drawn} />
      ))}
      <AnimatedCircle
        r={5}
        fill={color.yellow}
        stroke={color.ink}
        strokeWidth={1.5}
        animatedProps={dotProps}
      />
      {[0, stops.length - 1].map((i) => (
        <PlaceName key={stops[i].id} name={stops[i].name} point={line[i]} line={line} />
      ))}
    </G>
  );
}

function Stop({ point, at, drawn }: { point: Point; at: number; drawn: SharedValue<number> }) {
  const { x, y } = point;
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
function PlaceName(props: { name: string; point: Point; line: readonly Point[] }) {
  const { name, line } = props;
  const { x, y } = props.point;
  const middle = line.reduce((sum, point) => sum + point.y, 0) / line.length;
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
        {name}
      </SvgText>
      <SvgText {...text} fill={color.ink}>
        {name}
      </SvgText>
    </G>
  );
}
