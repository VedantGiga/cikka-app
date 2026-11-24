import { Modal, Platform } from 'react-native';

/**
 * Globally configures React Native's Modal component on Android to guarantee that
 * all popups, bottom sheets, and dialogs render edge-to-edge with 100% transparent
 * navigation bar and status bar backgrounds.
 */
if (Platform.OS === 'android') {
  const ModalComponent = Modal as any;
  if (ModalComponent) {
    ModalComponent.defaultProps = {
      ...(ModalComponent.defaultProps || {}),
      statusBarTranslucent: true,
      navigationBarTranslucent: true,
    };
  }
}
