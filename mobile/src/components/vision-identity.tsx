import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme';

import { markBox, markPalette, markPaths, wordBox, wordDots, wordPath } from './vision-art';

// On white the V and the wordmark are neutral black (docs/VISION_UI_DIRECTION.md); the awning keeps its orange.
const brand = { ...markPalette, cream: colors.text, fold: '#454545' } as const;

// Auth motion only. The panel coordinates are locked to the master SVG artwork.
const timing = {
  left: { delay: 0, duration: 330, x: -0.08, y: -0.12 },
  center: { delay: 65, duration: 330, x: 0, y: -0.14 },
  right: { delay: 130, duration: 330, x: 0.08, y: -0.12 },
  v: { delay: 285, duration: 365, x: 0, y: 0.15 },
} as const;

type LayerName = keyof typeof timing;
const drawOrder: readonly LayerName[] = ['v', 'left', 'right', 'center'];
type Props = { size?: number; animate?: boolean; decorative?: boolean };

function renderLayer(name: LayerName): ReactNode {
  if (name === 'v') return <><Path d={markPaths.fold} fill={brand.fold} /><Path d={markPaths.v} fill={brand.cream} /></>;
  return <Path d={markPaths[name]} fill={name === 'center' ? brand.ember : brand.orange} />;
}

function useReducedMotion(enabled: boolean) {
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      let current = true;
      const onChange = () => { if (current) setReduced(query?.matches ?? true); };
      queueMicrotask(onChange);
      query?.addEventListener('change', onChange);
      return () => {
        current = false;
        query?.removeEventListener('change', onChange);
      };
    }

    let current = true;
    let changed = false;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      setReduced(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(
      value => { if (current && !changed) setReduced(value); },
      () => { if (current && !changed) setReduced(true); },
    );
    return () => {
      current = false;
      sub.remove();
    };
  }, [enabled]);

  return reduced;
}

export function VisionIdentityMark({ size = 96, animate = false, decorative = false }: Props) {
  const reduced = useReducedMotion(animate);
  const started = useRef(false);
  const [layers] = useState(() => ({
    left: new Animated.Value(0),
    center: new Animated.Value(0),
    right: new Animated.Value(0),
    v: new Animated.Value(0),
  }));

  useEffect(() => {
    if (!animate || reduced === null) return;
    const names = Object.keys(timing) as LayerName[];
    if (reduced || started.current) {
      started.current = true;
      names.forEach(name => layers[name].setValue(1));
      return;
    }

    started.current = true;
    const opening = Animated.parallel(names.map(name => Animated.timing(layers[name], {
      toValue: 1,
      delay: timing[name].delay,
      duration: timing[name].duration,
      easing: Easing.bezier(0.2, 0.72, 0.2, 1),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    })));
    opening.start();
    return () => opening.stop();
  }, [animate, layers, reduced]);

  const animated = animate && reduced !== true;
  return (
    <View
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : 'Vision'}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}>
      {animated ? drawOrder.map(name => (
        <Animated.View
          key={name}
          testID={`vision-motion-${name}`}
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: layers[name],
              transform: [
                { translateX: layers[name].interpolate({ inputRange: [0, 1], outputRange: [timing[name].x * size, 0] }) },
                { translateY: layers[name].interpolate({ inputRange: [0, 1], outputRange: [timing[name].y * size, 0] }) },
              ],
            },
          ]}>
          <Svg width={size} height={size} viewBox={markBox}>{renderLayer(name)}</Svg>
        </Animated.View>
      )) : (
        <Svg width={size} height={size} viewBox={markBox}>
          {drawOrder.map(name => <G key={name}>{renderLayer(name)}</G>)}
        </Svg>
      )}
    </View>
  );
}

export function VisionWordmark({ width = 112 }: { width?: number }) {
  const naturalWidth = Number(wordBox.split(' ')[2]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Vision" pointerEvents="none">
      <Svg width={width} height={width * 88 / naturalWidth} viewBox={wordBox}>
        <Path d={wordPath} fill={brand.cream} />
        {wordDots.map(x => <Circle key={x} cx={x} cy={10} r={7.5} fill={brand.orange} />)}
      </Svg>
    </View>
  );
}

/** Header lockup: small mark + wordmark, as in the white Android direction. */
export function VisionLockup({ height = 28 }: { height?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: height * 0.22 }} accessible accessibilityRole="image" accessibilityLabel="Vision">
      <VisionIdentityMark size={height} decorative />
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <VisionWordmark width={height * 2.75} />
      </View>
    </View>
  );
}
