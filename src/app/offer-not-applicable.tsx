import React from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, ClipPath, Defs, G, Path, Pattern, Rect } from 'react-native-svg';

/**
 * Shown when an EXISTING Cikka user opens / applies a referral invite.
 * Referral rewards are only for brand-new users.
 */

const CIKKA_PURPLE = '#7C3AED';

/** Gift box (body, lid, ribbon). Ribbon colour is configurable. */
const Gift = ({ transform, color, ribbon = '#508df1' }: { transform: string; color: string; ribbon?: string }) => (
  <G transform={transform}>
    <Rect x={15} y={19} width={136} height={112} rx={6} fill={color} />
    <Path fill="#603800" opacity={0.16} d="M15 24h136v10H15Z" />
    <Rect width={167} height={28} rx={6} fill={color} />
    <Path
      fill={ribbon}
      d="M73 0L40 -2Q33 -3 36 -12L41 -24Q43 -30 50 -26L83 -8L116 -26Q123 -30 125 -23L131 -10Q133 -2 125 -2L94 0V131H73Z"
    />
  </G>
);

/** Price tag — Cikka purple (the reference used another brand's logo colours here). */
const Tag = ({ transform }: { transform: string }) => (
  <G transform={transform}>
    <Path fill="#FFFFFF" d="M0 18L25 0 51 18V67Q51 73 45 73H6Q0 73 0 67Z" />
    <Circle cx={25} cy={13} r={4} fill="#ffbe33" />
    <Path
      d="M17 40h17M17 50h12"
      stroke={CIKKA_PURPLE}
      strokeWidth={7}
      strokeLinecap="round"
    />
  </G>
);

const Tree = ({ transform }: { transform: string }) => (
  <G transform={transform} fill="#80a04a">
    <Path stroke="#79914f" strokeWidth={2} d="M0 0v31" />
    <Circle r={17} />
  </G>
);

const House = ({ transform }: { transform: string }) => (
  <G transform={transform}>
    <Path fill="#e0ebff" d="M-32 0v-43L0 -77 32 -43V0Z" />
    <Path stroke="#86b0f5" strokeWidth={9} fill="none" d="M-38 -42L0 -77 38 -42" />
    <Path fill="#90b9f7" d="M-10 0v-19a10 10 0 0 1 20 0V0Z" />
  </G>
);

const Shop = ({ transform }: { transform: string }) => (
  <G transform={transform}>
    <Path fill="#e0ebff" d="M0 0h46v44H0Z" />
    <Path fill="#9fc4fd" d="M15 44V25h16v19M0 0h46l3 15q0 10-49 4Z" />
    <Path fill="#87aff2" d="M0 0h10v15a6 6 0 0 1-12 0Zm17 0h12v15a6 6 0 0 1-12 0Zm18 0h11l3 15a7 7 0 0 1-14 0Z" />
  </G>
);

const Cloud = ({ transform }: { transform: string }) => (
  <Path transform={transform} fill="#FFFFFF" d="M0 50Q5 17 39 26C52 -8 98 -6 110 25Q147 18 151 50Z" />
);

/** Small gift/tag badge above the title. */
const Badge = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 80 80">
    <Defs>
      <ClipPath id="badgeCircle">
        <Circle cx={40} cy={40} r={40} />
      </ClipPath>
    </Defs>
    <G clipPath="url(#badgeCircle)">
      <Circle cx={40} cy={40} r={40} fill="#d7e6ff" />
      <Path fill="#ffbc31" d="M40 4l8 8-8 8-8-8Z" />
      <Path fill="#FFFFFF" d="M24 8l4 4-4 4-4-4zm32 0 4 4-4 4-4-4z" />
      <Gift transform="translate(7 30) scale(.4)" color="#ffbd2f" />
      <Tag transform="translate(43 34) scale(.4)" />
    </G>
  </Svg>
);

/** A golden bird carrying a gift over a hillside village. */
const Scene = ({ width }: { width: number }) => (
  <Svg width={width} height={(width * 664) / 720} viewBox="0 0 720 664">
    <Defs>
      <Pattern id="windows" width={11} height={16} patternUnits="userSpaceOnUse">
        <Rect width={6} height={10} rx={2} fill="#b3cef9" />
      </Pattern>
    </Defs>
    <Path fill="#FFFFFF" d="M0 110L363 74 0 197Z" />
    <Cloud transform="translate(587 109)" />
    <Cloud transform="translate(139 208) scale(.62)" />
    {/* bird */}
    <Path fill="#efa000" d="M347 42C342 -25 370 17 379 57Z" />
    <Path fill="#ffcf69" d="M399 57L377 50 362 52C333 12 273 -5 302 30Q320 54 324 70Q286 55 304 91C309 104 375 91 387 72Z" />
    <Circle cx={380} cy={60} r={2.2} fill="#000" />
    <Path fill="#1457bb" d="M387 58l12 -1 12 22-21 -3Z" />
    <Path fill="#508df1" d="M387 59L383 161H403L399 57Z" />
    <Gift transform="translate(302 148) rotate(10)" color="#ffbd2f" />
    <Path d="M394 164Q411 164 409 185" stroke="#eeeeee" strokeWidth={2} fill="none" />
    <Tag transform="translate(383 172)" />
    {/* hills & town */}
    <Path fill="#FFFFFF" d="M210 501Q254 366 370 461Q405 428 449 454Q475 386 544 387Q594 270 720 287V530H210Z" />
    <Path fill="#dfedc9" d="M0 258Q25 269 131 381V521H0ZM458 520Q562 382 720 411V521Z" />
    <Path fill="#c7e8d1" d="M0 413Q214 337 306 451L376 518H0Z" />
    <Path fill="#dfebff" d="M0 501v-95h26v-51l38 9v56h24v37h34v44ZM97 390v-66h41v28h43v38Z" />
    <Path fill="url(#windows)" d="M0 501v-90h25v90Zm65 0v-77h20v77Zm29 0v-40h24v40Zm7-158v-14h34v14Z" />
    <Path stroke="#a8c9fa" strokeWidth={4} d="M34 370v131M41 372v129M48 374v127M55 376v125M97 325h41M138 353h44" />
    <Shop transform="translate(547 457)" />
    <Path fill="#c9df97" d="M0 501H720V664H0Z" />
    <Path fill="#deedc8" d="M370 501C450 547 243 532 304 604Q339 638 333 664H454C434 603 281 592 394 541Q432 527 387 501Z" />
    <Gift transform="translate(197 453) scale(.37)" color="#e94c49" ribbon="#ffbc30" />
    <Shop transform="translate(252 457)" />
    <House transform="translate(449 513) scale(.58)" />
    <Gift transform="translate(103 495) scale(.38 .61)" color="#5091f5" ribbon="#ee504e" />
    <House transform="translate(99 607)" />
    <Gift transform="translate(599 495) scale(.5)" color="#38bd68" />
    <Shop transform="translate(652 535) scale(1 1.11)" />
    <Tree transform="translate(310 493)" />
    <Tree transform="translate(567 540)" />
    <Tree transform="translate(184 479) scale(.7)" />
    <Tree transform="translate(694 479) scale(.7)" />
    <Tree transform="translate(649 601)" />
    <Tree transform="translate(649 584) scale(.75)" />
    <Tree transform="translate(33 526) scale(1.1)" />
    <Tree transform="translate(33 505) scale(.85)" />
  </Svg>
);

export default function OfferNotApplicableScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Phone-portrait proportions from the design (also keeps tablets sensible).
  const w = Math.min(width, height * 0.5625);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)' as any);
    }
  };

  const handleSeeOffers = () => {
    router.replace('/(main)/rewards' as any);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ecf3ff" />

      <View style={[styles.inner, { width: w, paddingTop: insets.top }]}>
        <Pressable
          onPress={handleClose}
          style={styles.closeBtn}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Svg width={w * 0.045} height={w * 0.045} viewBox="0 0 32 32">
            <Path d="M5 5L27 27M27 5L5 27" stroke="#40474b" strokeWidth={3} />
          </Svg>
        </Pressable>

        <View style={[styles.textBlock, { marginTop: height * 0.035 }]}>
          <Badge size={w * 0.112} />
          <Text style={[styles.title, { fontSize: w * 0.0508, lineHeight: w * 0.0508 * 1.27, marginTop: height * 0.035 }]}>
            This offer isn't available for your account
          </Text>
          <Text style={[styles.subtitle, { fontSize: w * 0.0385, lineHeight: w * 0.0385 * 1.45 }]}>
            Referral rewards are only for new Cikka users. Since you already have a Cikka account, this invite can't be applied.
          </Text>
        </View>

        <View style={styles.sceneWrap} pointerEvents="none" accessible accessibilityLabel="A golden bird carries a gift over a village">
          <Scene width={w} />
        </View>

        <View style={[styles.nav, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable
            onPress={handleSeeOffers}
            style={({ pressed }) => [styles.action, { width: w * 0.89 }, pressed && styles.actionPressed]}
            accessibilityRole="button"
          >
            <Text style={[styles.actionText, { fontSize: Math.max(14, w * 0.0335) }]}>See more offers</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ecf3ff',
    alignItems: 'center',
  },
  inner: {
    flex: 1,
  },
  closeBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    color: '#202427',
    textAlign: 'center',
    fontWeight: '400',
    letterSpacing: -0.2,
  },
  subtitle: {
    color: '#41494e',
    textAlign: 'center',
    marginTop: 10,
  },
  sceneWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  nav: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    paddingTop: 16,
  },
  action: {
    backgroundColor: '#0c58cc',
    borderRadius: 50,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: {
    backgroundColor: '#084ab1',
  },
  actionText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
