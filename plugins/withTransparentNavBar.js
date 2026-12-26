const {
  createRunOncePlugin,
  withAndroidStyles,
  withMainActivity,
  AndroidConfig,
} = require('expo/config-plugins');

/**
 * Expo Config Plugin to guarantee 100% transparent Android navigation bar in standalone APK builds.
 *
 * 1. Native MainActivity:
 *    - Calls WindowCompat.setDecorFitsSystemWindows(window, false) to enable true native edge-to-edge.
 *    - Sets window.navigationBarColor = Color.TRANSPARENT.
 *    - Disables window.isNavigationBarContrastEnforced = false (Android 10+).
 *    - Re-enforces transparency on onWindowFocusChanged.
 *
 * 2. Native styles.xml:
 *    - Sets android:enforceNavigationBarContrast = false.
 *    - Sets android:navigationBarColor = @android:color/transparent.
 *    - Sets android:windowDrawsSystemBarBackgrounds = true.
 */
function withTransparentNavBar(config) {
  // 1. Modify styles.xml
  config = withAndroidStyles(config, (config) => {
    config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:enforceNavigationBarContrast',
      value: 'false',
    });

    config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:navigationBarColor',
      value: '@android:color/transparent',
    });

    config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:windowDrawsSystemBarBackgrounds',
      value: 'true',
    });

    config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:windowLayoutInDisplayCutoutMode',
      value: 'shortEdges',
    });

    // 2. Also apply to Theme.App.SplashScreen to avoid any cold-start flash
    const splashTheme = { name: 'Theme.App.SplashScreen', parent: 'Theme.SplashScreen' };
    config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: splashTheme,
      name: 'android:navigationBarColor',
      value: '@color/navigationBarColor',
    });
    config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: splashTheme,
      name: 'android:enforceNavigationBarContrast',
      value: 'false',
    });

    // 3. Override React Native Modal & Popup Dialog Themes to guarantee transparent navigation bar
    //    while preserving React Native's transparent windowBackground (avoiding solid white Modal backdrops).
    const fullScreenDialogTheme = { name: 'Theme.FullScreenDialog' };
    [
      { name: 'android:windowNoTitle', value: 'true' },
      { name: 'android:windowIsFloating', value: 'false' },
      { name: 'android:windowBackground', value: '@android:color/transparent' },
      { name: 'android:windowIsTranslucent', value: 'true' },
      { name: 'android:colorBackgroundCacheHint', value: '@null' },
    ].forEach(({ name, value }) => {
      config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
        add: true,
        parent: fullScreenDialogTheme,
        name,
        value,
      });
    });

    const modalThemes = [
      fullScreenDialogTheme,
      { name: 'Theme.FullScreenDialogAnimatedSlide', parent: 'Theme.FullScreenDialog' },
      { name: 'Theme.FullScreenDialogAnimatedFade', parent: 'Theme.FullScreenDialog' },
    ];

    modalThemes.forEach((theme) => {
      config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
        add: true,
        parent: theme,
        name: 'android:navigationBarColor',
        value: '@color/navigationBarColor',
      });
      config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
        add: true,
        parent: theme,
        name: 'android:enforceNavigationBarContrast',
        value: 'false',
      });
      config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
        add: true,
        parent: theme,
        name: 'android:windowDrawsSystemBarBackgrounds',
        value: 'true',
      });
    });

    return config;
  });

  // 2. Modify MainActivity.kt to enforce native Window edge-to-edge & contrast disable
  config = withMainActivity(config, (config) => {
    let contents = config.modResults.contents;

    // Check if already injected
    if (contents.includes('WindowCompat.setDecorFitsSystemWindows')) {
      return config;
    }

    // Snippet to inject into onCreate
    const edgeToEdgeSnippet = `
    // Native Edge-to-Edge & Transparent Navigation Bar
    androidx.core.view.WindowCompat.setDecorFitsSystemWindows(window, false)
    window.navigationBarColor = android.graphics.Color.TRANSPARENT
    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
      window.isNavigationBarContrastEnforced = false
    }
`;

    // Inject into onCreate after super.onCreate
    if (contents.includes('super.onCreate(')) {
      contents = contents.replace(
        /(super\.onCreate\([^)]*\))/,
        `$1\n${edgeToEdgeSnippet}`
      );
    }

    // Inject onWindowFocusChanged to guarantee transparency when app regains focus
    const focusSnippet = `
  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      window.navigationBarColor = android.graphics.Color.TRANSPARENT
      if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
        window.isNavigationBarContrastEnforced = false
      }
    }
  }
`;

    if (!contents.includes('onWindowFocusChanged')) {
      // Insert before the last closing brace of MainActivity
      const lastBraceIdx = contents.lastIndexOf('}');
      if (lastBraceIdx !== -1) {
        contents = contents.slice(0, lastBraceIdx) + focusSnippet + contents.slice(lastBraceIdx);
      }
    }

    config.modResults.contents = contents;
    return config;
  });

  return config;
}

module.exports = createRunOncePlugin(withTransparentNavBar, 'withTransparentNavBar', '1.0.0');
