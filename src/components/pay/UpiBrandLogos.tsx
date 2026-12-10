import React from 'react';
import { Image } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const PHONEPE_IMG = require('../../../assets/images/upi/phonepe.png');
const PAYTM_IMG = require('../../../assets/images/upi/paytm.png');
const GPAY_IMG = require('../../../assets/images/upi/gpay.png');

/** Official PhonePe mark (transparent background). */
export function PhonePeLogo({ size = 30 }: { size?: number }) {
  return <Image source={PHONEPE_IMG} style={{ width: size, height: size }} resizeMode="contain" />;
}

/** Official Paytm wordmark (transparent background, ~3:1). */
export function PaytmLogo({ size = 30 }: { size?: number }) {
  return <Image source={PAYTM_IMG} style={{ width: size * 2.4, height: size * 0.8 }} resizeMode="contain" />;
}

/** Official Google Pay mark (transparent background). */
export function GPayLogo({ size = 22 }: { size?: number }) {
  return <Image source={GPAY_IMG} style={{ width: size, height: size }} resizeMode="contain" />;
}

/** BHIM chevrons. */
export function BhimLogo({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 4l7 8-7 8V4z" fill="#F97316" />
      <Path d="M12 4l7 8-7 8V4z" fill="#16A34A" />
    </Svg>
  );
}

export const UPI_APP_LABELS: Record<string, string> = {
  gpay: 'GPay',
  phonepe: 'PhonePe',
  paytm: 'Paytm',
  bhim: 'BHIM',
  cred: 'CRED',
};

/** Logo for a UPI app id (gpay | phonepe | paytm | bhim). */
export function UpiAppLogo({ app, size = 18 }: { app: string; size?: number }) {
  if (app === 'phonepe') return <PhonePeLogo size={size} />;
  if (app === 'paytm') return <PaytmLogo size={size} />;
  if (app === 'gpay') return <GPayLogo size={size} />;
  if (app === 'bhim') return <BhimLogo size={size} />;
  return null;
}
