import { useEffect, useState } from 'react';
import { Keyboard, KeyboardEvent, Platform, useWindowDimensions } from 'react-native';

/**
 * Tracks the active soft keyboard height across both older Android devices
 * (adjustResize / adjustPan) and newer Android 14/15 edge-to-edge devices
 * as well as iOS, including inside React Native <Modal> overlays.
 */
export function useKeyboardHeight(): number {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const { height: windowHeight } = useWindowDimensions();

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (event: KeyboardEvent) => {
      const endHeight = event?.endCoordinates?.height ?? 0;
      const screenY = event?.endCoordinates?.screenY;
      // On some Android configurations screenY gives a more reliable delta if height is 0.
      const computed =
        endHeight > 0
          ? endHeight
          : typeof screenY === 'number' && windowHeight > screenY
            ? windowHeight - screenY
            : 0;
      setKeyboardHeight(Math.max(0, computed));
    };

    const onHide = () => {
      setKeyboardHeight(0);
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    const frameSub =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardWillChangeFrame', (event) => {
            if (event?.endCoordinates?.screenY >= windowHeight) {
              setKeyboardHeight(0);
            }
          })
        : null;

    return () => {
      showSub.remove();
      hideSub.remove();
      frameSub?.remove();
    };
  }, [windowHeight]);

  return keyboardHeight;
}
