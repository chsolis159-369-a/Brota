/**
 * npm instala react-native-reanimated y react-native-worklets como dependencias pares de expo-router
 * (react-native-drawer-layout) y expo-modules-core, aunque la app no los use. Se excluyen del
 * autolinking para no compilar su código nativo (D-22). Si algún día se usa Drawer o reanimated,
 * hay que quitar esta exclusión y resolver el límite de rutas de Windows.
 *
 * Excepción (D-63): worklets se vincula en iOS. El podspec de react-native-gesture-handler pide el
 * pod RNWorklets cuando encuentra el paquete en node_modules, y sin él `pod install` falla. iOS se
 * compila en las Mac de EAS, donde no está el límite de rutas de Windows.
 */
module.exports = {
  dependencies: {
    'react-native-reanimated': { platforms: { android: null, ios: null } },
    'react-native-worklets': { platforms: { android: null } },
  },
};
