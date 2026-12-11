import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { useThemeColor } from 'heroui-native';
import type { Food } from '../types/food';
import { illustrationKind } from '../utils/illustration-kind';

export function FoodIllustration({ food, size = 76 }: { food: Food; size?: number }) {
  const accent = useThemeColor('accent');
  const ink = useThemeColor('foreground');
  const kind = illustrationKind(food);
  const wash = { fill: accent, fillOpacity: 0.12 };

  const drawings = {
    rice: () => <><Path d="M17 49h66c-2 22-16 33-33 33S19 71 17 49Z" {...wash} /><Path d="M22 48c2-18 54-18 56 0 M31 80h38 M28 58q3 11 12 14" /><Ellipse cx={34} cy={41} rx={2} ry={5} transform="rotate(-35 34 41)" /><Ellipse cx={48} cy={36} rx={2} ry={5} transform="rotate(25 48 36)" /><Ellipse cx={62} cy={41} rx={2} ry={5} transform="rotate(-25 62 41)" /><Path d="m43 43 4 3 m10-2 4-3 M40 17q-5 6 0 12 M58 14q-5 6 0 12" /></>,
    beans: () => <><Path d="M17 49h66c-2 22-16 33-33 33S19 71 17 49Z" {...wash} /><Path d="M22 48c3-16 53-16 56 0 M31 80h38" /><Path d="M30 37c-8 2-5 11 1 11 8 0 11-12 4-12q-4 0-3 5 M48 31c-7 0-9 10-3 12 7 4 16-7 10-10q-4-2-6 2 M66 37c-6-3-12 4-8 8 6 6 16-3 12-7q-3-3-6 0" /></>,
    bread: () => <><Path d="M22 44c-9-3-11-15-4-23 7-7 17-9 24-4 12-7 33-1 36 14 2 7-1 13-7 15v35H25Z" {...wash} /><Path d="M31 24c12-11 32-4 34 9 2 7-1 11-6 13v35 M25 81h46 M34 35q-3 4-2 8 M46 29q-3 4-2 8 M39 60h9 M38 70h12" /></>,
    milk: () => <><Path d="m29 30 12-17h29v68H29Z" {...wash} /><Path d="M29 30h30l11-17 M59 30v51 M41 13v17 M29 56q13-9 30 0 M34 71h16" /><Path d="M45 38c-2 4-6 7-6 11a6 6 0 0 0 12 0c0-4-4-7-6-11Z" /></>,
    cheese: () => <><Path d="m18 56 49-31 15 43-64 13Z" {...wash} /><Path d="M18 56 71 44 M71 44l11 24 M18 56v25" /><Circle cx={39} cy={64} r={5} /><Circle cx={65} cy={58} r={4} /><Path d="M57 37a4 4 0 0 1 5 4 M25 73l4-1" /></>,
    meat: () => <><Path d="M19 49c1-18 18-29 36-27 18 1 31 18 29 34-1 19-19 28-38 27-20-1-29-15-27-34Z" {...wash} /><Path d="M28 48c0-12 12-19 25-17 13 1 23 12 22 24-1 13-14 20-28 18-13-1-20-11-19-25Z M42 34l-5 13 8 11-2 12 M52 32l-4 15 9 9 1 15" /><Ellipse cx={66} cy={53} rx={5} ry={7} /></>,
    poultry: () => <><Path d="M39 27c14-10 34-5 39 10 6 17-5 34-23 34-7 0-14-3-18-8l-12 9-8-10 14-11c-3-9 0-18 8-24Z" {...wash} /><Path d="m25 72-7 7 M17 62l-7 7 M15 69c-7-4-12 4-7 9 3 3 6 1 8 0 0 6 8 7 11 2 2-4-1-8-6-7 M50 32q16-4 20 11 M44 58q7 6 15 3" /></>,
    fish: () => <><Path d="M18 51c20-27 43-26 61 0-18 26-41 27-61 0Z" {...wash} /><Path d="m78 51 11-16v32Z M35 36q-10 15 0 30 M45 41q8 10 0 20 M53 36l4-9 9 9 M52 67l7 9 7-10" /><Circle cx={27} cy={48} r={2} /></>,
    vegetables: () => <><Path d="M57 30c12 4 14 14 7 24L30 83c-3 2-6 0-5-4l14-40c4-10 10-12 18-9Z" {...wash} /><Path d="M52 29q-5-15 5-20 M56 29Q67 5 76 15 74 25 56 29 M57 30q20-8 25 2 M38 45l10 5 M34 58l8 3 M47 61l9 4" /></>,
    banana: () => <><Path d="M24 24c-2 20 11 43 35 43 12 0 20-5 27-15-2 21-18 33-36 29C24 76 12 49 19 24Z" {...wash} /><Path d="m19 24-2-9 8-2 1 10 M27 32c1 23 20 44 43 39 M77 61l9-9 3 3 M32 46l4 9" /></>,
    fruit: () => <><Path d="M50 31C30 16 15 33 20 57c4 18 13 28 23 26q7-3 14 0c10 2 20-10 24-28 5-24-11-38-31-24Z" {...wash} /><Path d="M50 31q-2-17 9-23 M52 21Q64 5 78 11 74 26 52 21 M30 42q-6 12 1 23" /></>,
    beverage: () => <><Path d="M41 17h18v13c0 8 13 12 13 24v26q0 7-8 7H36q-8 0-8-7V54c0-12 13-16 13-24Z" {...wash} /><Rect x={39} y={9} width={22} height={8} rx={3} /><Path d="M29 49q21 8 42 0 M29 71q21 8 42 0 M43 27v7 M37 42l-3 5" /></>,
    cake: () => <><Path d="m21 43 45-20 15 18v38H21Z" {...wash} /><Path d="M21 43h60 M21 57h60 M21 68h60 M31 47v4 M44 46v5 M59 46v5 M72 46v5" /><Circle cx={58} cy={27} r={6} /><Path d="M58 21q0-8 7-9 M29 79h48" /></>,
    biscuit: () => <><Circle cx={50} cy={49} r={31} {...wash} /><Circle cx={50} cy={49} r={24} strokeDasharray="2 6" /><Path d="M36 35l5-2 2 5-5 3Z M57 40l6-2 2 6-5 2Z M40 49l5 1-1 6-5-1Z M51 62l5-1 2 5-5 2Z" /><Circle cx={60} cy={29} r={2} /><Circle cx={29} cy={50} r={2} /></>,
    oil: () => <><Path d="M41 21h18v18l12 14v27q0 7-7 7H36q-7 0-7-7V53l12-14Z" {...wash} /><Rect x={39} y={11} width={22} height={10} rx={2} /><Path d="M30 58h40 M30 77h40 M50 42c-1 4-7 8-7 13a7 7 0 0 0 14 0c0-5-6-9-7-13Z M37 64v7" /></>,
    meal: () => <><Circle cx={51} cy={50} r={29} {...wash} /><Circle cx={51} cy={50} r={21} /><Path d="M8 22v20q0 6 6 6V81 M14 22v20 M20 22v20q0 6-6 6 M91 22c-9 8-10 21-3 26h3v33 M40 43q9-9 20 0 M39 53q11 10 23 0" /></>,
    package: () => <><Path d="m25 27 12-13h37v68H25Z" {...wash} /><Path d="M25 27h37l12-13 M62 27v55 M37 14v13" /><Rect x={32} y={39} width={22} height={20} rx={5} /><Path d="M36 69h14 M36 75h10" /></>,
  };

  return <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
    <G stroke={accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none">{drawings[kind]()}</G>
    <Path d="M25 93h50" stroke={ink} strokeOpacity={0.12} strokeWidth={2} strokeLinecap="round" />
  </Svg>;
}
