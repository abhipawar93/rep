/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    // A warm paper + coral + ink palette: a quiet library with a memorable spark.
    text: '#242238',
    tint: '#F2675C',
    background: '#FBF8F2',
    foreground: '#242238',
    card: '#FFFDFC',
    cardForeground: '#242238',
    primary: '#F2675C',
    primaryForeground: '#FFFDFC',
    secondary: '#F2EDE4',
    secondaryForeground: '#514A67',
    muted: '#F3EEE7',
    mutedForeground: '#837B8B',
    accent: '#FBE2D6',
    accentForeground: '#9F4A43',
    destructive: '#C8565C',
    destructiveForeground: '#FFFDFC',
    border: '#E7DED4',
    input: '#E1D7CD',
    success: '#4C8B75',
    warning: '#C68A45',
    ink: '#332C5A',
    surfaceAlt: '#F7EDE5',
    overlay: '#241F35',
  },
  dark: {
    text: '#F8F1E8',
    tint: '#FF8275',
    background: '#211E30',
    foreground: '#F8F1E8',
    card: '#2C2840',
    cardForeground: '#F8F1E8',
    primary: '#FF8275',
    primaryForeground: '#211E30',
    secondary: '#3A344F',
    secondaryForeground: '#EEE2D7',
    muted: '#342F45',
    mutedForeground: '#B4A9B7',
    accent: '#553B48',
    accentForeground: '#FFC0AA',
    destructive: '#EE7778',
    destructiveForeground: '#211E30',
    border: '#443D55',
    input: '#514862',
    success: '#79B59D',
    warning: '#E0AA68',
    ink: '#E8A29C',
    surfaceAlt: '#3B3043',
    overlay: '#100E19',
  },
  radius: 18,
};

export default colors;
