import Svg, { Circle, Path } from 'react-native-svg';
import { color } from '@/theme';

// India Gate, Gateway of India, Vidhana Soudha, Charminar, the beach lighthouse and Howrah Bridge.
const landmarks: Partial<Record<string, string>> = {
  delhi:
    'M13 36V29H15V14H12V11H17V7H31V11H36V14H33V29H35V36 M15 14H33 M17 11H31 M20 36V25A4 4 0 0 1 28 25V36 M21 17H27 M13 29H17 M31 29H35',
  mumbai:
    'M6 36V17H15V13H33V17H42V36 M16 36V13 M32 36V13 M19 36V27Q19 22 24 20Q29 22 29 27V36 M7 17V13Q10 6 13 13V17 M35 17V13Q38 6 41 13V17 M10 10V7 M38 10V7 M10 23V30 M38 23V30 M20 16H28',
  bengaluru:
    'M5 36V20H43V36 M3 24H45 M14 20V16H34V20 M18 16Q18 9 24 8Q30 9 30 16 M24 8V4 M6 20Q9 10 12 20 M36 20Q39 10 42 20 M9 27V33 M14 27V33 M19 27V33 M24 27V33 M29 27V33 M34 27V33 M39 27V33 M16 36H32',
  hyderabad:
    'M9 36V14H15V36 M33 36V14H39V36 M8 18H16 M32 18H40 M9 14Q9 9 12 7Q15 9 15 14 M33 14Q33 9 36 7Q39 9 39 14 M15 17H33 M15 22H33 M20 17V22 M24 17V22 M28 17V22 M18 36Q18 28 24 25Q30 28 30 36 M8 27H15 M33 27H40',
  chennai:
    'M14 32L17 15H27L30 32 M15 26H29 M16 20H28 M14 15H30 M18 15V10H26V15 M16 10L22 5L28 10 M4 33Q9 30 14 33T24 33T34 33T44 33 M34 17L38 19L42 16',
  kolkata:
    'M3 30H45 M4 25L13 12L21 21H27L35 12L44 25 M13 35V12L18 30 M35 35V12L30 30 M5 25H43 M8 25V30 M40 25V30 M18 25L24 30L30 25 M10 18L13 25 M38 18L35 25',
};

export const hasLandmark = (id: string) => typeof landmarks[id] === 'string';

export function Landmark({ id, selected }: { id: string; selected: boolean }) {
  return (
    <Svg width={52} height={44} viewBox="0 0 48 40" aria-hidden>
      <Circle cx={34} cy={11} r={8} fill={color.yellow} />
      <Path
        d={landmarks[id] + ' M3 36H45'}
        stroke={selected ? color.white : color.green}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
