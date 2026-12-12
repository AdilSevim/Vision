import { useState } from 'react';
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type Props = Omit<PressableProps, 'style'> & {
  /** Visual style (scaled). */
  style?: StyleProp<ViewStyle>;
  /** Layout style for the touch target itself, e.g. flex or width inside a row/grid. */
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
};

/** Pressable with a short spring "give" on touch. The app's one tactile signature. */
export function PressableScale({ style, containerStyle, scaleTo = 0.97, children, onPressIn, onPressOut, ...rest }: Props) {
  const [scale] = useState(() => new Animated.Value(1));
  const spring = (to: number) =>
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 40, bounciness: to === 1 ? 6 : 0 }).start();

  return (
    <Pressable
      {...rest}
      style={containerStyle}
      onPressIn={(e) => {
        spring(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        spring(1);
        onPressOut?.(e);
      }}>
      <Animated.View style={[{ flexGrow: 1 }, style, { transform: [{ scale }] }]}>{children as React.ReactNode}</Animated.View>
    </Pressable>
  );
}
