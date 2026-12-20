import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import type { UnwindExerciseId } from '@/features/unwind/exercises';

interface UnwindIllustrationProps {
  id: UnwindExerciseId;
  size?: number;
}

/**
 * Custom warm pastel SVG illustrations for SOUL's Unwind exercises.
 */
export function UnwindIllustration({ id, size = 64 }: UnwindIllustrationProps) {
  switch (id) {
    case 'guided-breathing':
      return (
        <Svg width={size} height={size} viewBox="0 0 80 80">
          <Circle cx="40" cy="40" r="34" fill="#E2F1EA" />
          <Circle cx="40" cy="40" r="24" fill="#BFE0D0" opacity={0.75} />
          <Circle cx="40" cy="40" r="14" fill="#357A60" opacity={0.22} />
          <Path
            d="M27 49 Q40 24 55 30 Q49 52 27 49 Z"
            fill="#357A60"
            opacity={0.85}
          />
          <Path
            d="M29 48 Q40 40 50 33"
            stroke="#F8F7F2"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      );

    case 'box-breathing':
      return (
        <Svg width={size} height={size} viewBox="0 0 80 80">
          <Rect x="10" y="10" width="60" height="60" rx="20" fill="#ECE9FA" />
          <Rect
            x="21"
            y="21"
            width="38"
            height="38"
            rx="12"
            fill="#DCD6F7"
            stroke="#675B9E"
            strokeWidth="2.4"
          />
          <Circle cx="21" cy="21" r="4" fill="#675B9E" />
          <Circle cx="59" cy="21" r="4" fill="#675B9E" opacity={0.5} />
          <Circle cx="59" cy="59" r="4" fill="#675B9E" opacity={0.5} />
          <Circle cx="21" cy="59" r="4" fill="#675B9E" opacity={0.5} />
        </Svg>
      );

    case 'grounding':
      return (
        <Svg width={size} height={size} viewBox="0 0 80 80">
          <Circle cx="40" cy="40" r="34" fill="#F5EEDD" />
          {/* Balanced cairn pebbles */}
          <Ellipse cx="40" cy="58" rx="22" ry="8" fill="#D9C39F" />
          <Ellipse cx="40" cy="45" rx="16" ry="7" fill="#F7D1BE" />
          <Ellipse cx="40" cy="34" rx="11" ry="6" fill="#C5E3D4" />
          <Circle cx="40" cy="23" r="5" fill="#8C7046" opacity={0.75} />
        </Svg>
      );

    case 'bubbles':
      return (
        <Svg width={size} height={size} viewBox="0 0 80 80">
          <Circle cx="40" cy="40" r="34" fill="#FBE8DF" />
          <Circle cx="30" cy="34" r="15" fill="#F7D1BE" stroke="#C4634C" strokeWidth="1.8" />
          <Ellipse cx="25" cy="28" rx="4.5" ry="2.2" transform="rotate(-25 25 28)" fill="#FFFFFF" opacity={0.75} />
          <Circle cx="53" cy="46" r="12" fill="#DCD6F7" stroke="#675B9E" strokeWidth="1.6" />
          <Ellipse cx="49" cy="41" rx="3.5" ry="1.8" transform="rotate(-25 49 41)" fill="#FFFFFF" opacity={0.75} />
          <Circle cx="49" cy="24" r="7" fill="#F8E5A6" stroke="#B88224" strokeWidth="1.4" />
        </Svg>
      );

    case 'meditation':
      return (
        <Svg width={size} height={size} viewBox="0 0 80 80">
          <Circle cx="40" cy="40" r="34" fill="#FDF3D3" />
          <Circle cx="40" cy="40" r="24" fill="#F8E5A6" opacity={0.7} />
          <Path
            d="M46 24 A16 16 0 1 0 56 50 A12 12 0 1 1 46 24 Z"
            fill="#B88224"
            opacity={0.88}
          />
          <Circle cx="54" cy="28" r="2.6" fill="#B88224" opacity={0.6} />
          <Path
            d="M24 58 Q40 53 56 58"
            stroke="#B88224"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            opacity={0.5}
          />
        </Svg>
      );
  }
}
