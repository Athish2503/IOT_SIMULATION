declare module '@react-native-community/slider' {
  import type React from 'react';
  import type { StyleProp, ViewStyle } from 'react-native';

  export type SliderProps = {
    style?: StyleProp<ViewStyle>;
    minimumValue?: number;
    maximumValue?: number;
    value?: number;
    onValueChange?: (value: number) => void;
    minimumTrackTintColor?: string;
    maximumTrackTintColor?: string;
    disabled?: boolean;
  };

  const Slider: React.ComponentType<SliderProps>;
  export default Slider;
}
