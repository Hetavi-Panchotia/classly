/**
 * Classly — Typography System
 * Manrope Font Family & Exact Typography Scale matching Section 5
 */

export const fontFamilies = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semiBold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extraBold: 'Manrope_800ExtraBold',
};

export const typography = {
  heroHeading: {
    fontFamily: fontFamilies.extraBold,
    fontSize: 32,
    lineHeight: 40,
  },
  screenTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 26,
    lineHeight: 34,
  },
  sectionHeading: {
    fontFamily: fontFamilies.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  cardHeading: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    lineHeight: 24,
  },
  largeStatistics: {
    fontFamily: fontFamilies.extraBold,
    fontSize: 28,
    lineHeight: 34,
  },
  largeBody: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  regularBody: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  mediumBody: {
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    lineHeight: 21,
  },
  buttonLabel: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  inputLabel: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  metadata: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    lineHeight: 15,
  },
};

export default typography;

