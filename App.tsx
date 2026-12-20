import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

const MAX_DOTS = 12;
const STAGE = 300;

type Shape = 'circle' | 'square' | 'diamond';
type Theme = { name: string; bg: [string, string, string]; hue: number; accent: string };

const THEMES: Theme[] = [
  { name: 'Sunset', bg: ['#2b0f3a', '#5a1846', '#140818'], hue: 330, accent: '#ff7aa8' },
  { name: 'Ocean', bg: ['#04162e', '#0b3a5c', '#020a17'], hue: 190, accent: '#5fd4ff' },
  { name: 'Neon', bg: ['#0a0a12', '#1b1035', '#050508'], hue: 275, accent: '#b98cff' },
  { name: 'Forest', bg: ['#06180f', '#0f3a26', '#030b06'], hue: 140, accent: '#6dffb0' },
];

const DEFAULTS = { speed: 0.35, size: 22, count: 7, spread: 105, hue: THEMES[0].hue };

function hslToHex(h: number, s: number, l: number) {
  'worklet';
  const hh = ((h % 360) + 360) % 360;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + hh / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    const v = Math.round(c * 255).toString(16);
    return v.length === 1 ? '0' + v : v;
  };
  return '#' + f(0) + f(8) + f(4);
}

function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

type Values = {
  phase: SharedValue<number>;
  size: SharedValue<number>;
  count: SharedValue<number>;
  spread: SharedValue<number>;
  hue: SharedValue<number>;
  shape: SharedValue<number>; // 0 circle, 1 square, 2 diamond
};

function Dot({ index, v }: { index: number; v: Values }) {
  const style = useAnimatedStyle(() => {
    const n = v.count.value;
    const visible = Math.max(0, Math.min(1, n - index));
    const angle = v.phase.value * Math.PI * 2 + (index / Math.max(n, 1)) * Math.PI * 2;
    const wobble = 1 + 0.18 * Math.sin(v.phase.value * Math.PI * 6 + index * 1.3);
    const r = v.spread.value * wobble;
    const s = v.size.value * (0.75 + 0.35 * Math.sin(v.phase.value * Math.PI * 4 + index));
    const shape = v.shape.value;
    const radius = s / 2 - Math.min(shape, 1) * (s / 2 - s * 0.18);
    const rotate = v.phase.value * 360 * 2 + Math.max(0, shape - 1) * 45;
    const color = hslToHex(v.hue.value + (index / Math.max(n, 1)) * 120, 0.9, 0.64);
    return {
      width: s,
      height: s,
      borderRadius: radius,
      backgroundColor: color,
      shadowColor: color,
      opacity: visible,
      transform: [
        { translateX: Math.cos(angle) * r - s / 2 },
        { translateY: Math.sin(angle) * r - s / 2 },
        { rotate: `${rotate}deg` },
        { scale: 0.4 + 0.6 * visible },
      ],
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

function Core({ v }: { v: Values }) {
  const glow = useAnimatedStyle(() => {
    const pulse = 1 + 0.12 * Math.sin(v.phase.value * Math.PI * 8);
    const d = v.spread.value * 0.55 * pulse;
    return {
      width: d,
      height: d,
      borderRadius: d / 2,
      transform: [{ translateX: -d / 2 }, { translateY: -d / 2 }],
      backgroundColor: hslToHex(v.hue.value, 0.85, 0.55),
      opacity: 0.22,
    };
  });
  const core = useAnimatedStyle(() => {
    const pulse = 1 + 0.18 * Math.sin(v.phase.value * Math.PI * 8);
    const d = 26 * pulse;
    return {
      width: d,
      height: d,
      borderRadius: d / 2,
      transform: [{ translateX: -d / 2 }, { translateY: -d / 2 }],
      backgroundColor: hslToHex(v.hue.value + 30, 0.95, 0.78),
      shadowColor: hslToHex(v.hue.value, 0.9, 0.6),
    };
  });
  return (
    <>
      <Animated.View style={[styles.abs, glow]} />
      <Animated.View style={[styles.abs, styles.core, core]} />
    </>
  );
}

function Control({
  label,
  value,
  display,
  min,
  max,
  step,
  accent,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step?: number;
  accent: string;
  onChange: (n: number) => void;
}) {
  return (
    <View style={styles.control}>
      <View style={styles.controlHead}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color: accent }]}>{display}</Text>
      </View>
      <Slider
        style={styles.slider}
        value={value}
        minimumValue={min}
        maximumValue={max}
        step={step ?? 0}
        minimumTrackTintColor={accent}
        maximumTrackTintColor="rgba(255,255,255,0.18)"
        thumbTintColor="#ffffff"
        onValueChange={onChange}
      />
    </View>
  );
}

function Chip({
  label,
  active,
  accent,
  onPress,
}: {
  label: string;
  active?: boolean;
  accent: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        active && { backgroundColor: accent, borderColor: accent },
        pressed && { transform: [{ scale: 0.94 }] },
      ]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function Screen() {
  const [themeIdx, setThemeIdx] = useState(0);
  const theme = THEMES[themeIdx];
  const [playing, setPlaying] = useState(true);
  const [reversed, setReversed] = useState(false);
  const [shape, setShape] = useState<Shape>('circle');
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [size, setSize] = useState(DEFAULTS.size);
  const [count, setCount] = useState(DEFAULTS.count);
  const [spread, setSpread] = useState(DEFAULTS.spread);
  const [hue, setHue] = useState(DEFAULTS.hue);
  // Slider positions only move on reset/randomize so dragging stays smooth.
  const [sliderKey, setSliderKey] = useState(0);

  const v: Values = {
    phase: useSharedValue(0),
    size: useSharedValue(DEFAULTS.size),
    count: useSharedValue(DEFAULTS.count),
    spread: useSharedValue(DEFAULTS.spread),
    hue: useSharedValue(DEFAULTS.hue),
    shape: useSharedValue(0),
  };
  const speedSV = useSharedValue(DEFAULTS.speed);
  const dir = useSharedValue(1);

  const frame = useFrameCallback((f) => {
    const dt = (f.timeSincePreviousFrame ?? 16) / 1000;
    v.phase.value += dt * speedSV.value * dir.value;
  }, true);

  const apply = (next: { speed: number; size: number; count: number; spread: number; hue: number }) => {
    setSpeed(next.speed);
    setSize(next.size);
    setCount(next.count);
    setSpread(next.spread);
    setHue(next.hue);
    speedSV.value = withTiming(next.speed, { duration: 500 });
    v.size.value = withSpring(next.size);
    v.count.value = withSpring(next.count);
    v.spread.value = withSpring(next.spread);
    v.hue.value = withTiming(next.hue, { duration: 600 });
    setSliderKey((k) => k + 1);
  };

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    frame.setActive(next);
  };

  const toggleReverse = () => {
    const next = !reversed;
    setReversed(next);
    dir.value = withTiming(next ? -1 : 1, { duration: 450 });
  };

  const pickShape = (s: Shape) => {
    setShape(s);
    v.shape.value = withSpring(s === 'circle' ? 0 : s === 'square' ? 1 : 2);
  };

  const pickTheme = (i: number) => {
    setThemeIdx(i);
    setHue(THEMES[i].hue);
    v.hue.value = withTiming(THEMES[i].hue, { duration: 600 });
    setSliderKey((k) => k + 1);
  };

  const randomize = () => {
    const r = (a: number, b: number) => a + Math.random() * (b - a);
    apply({
      speed: +r(0.1, 1.2).toFixed(2),
      size: Math.round(r(10, 40)),
      count: Math.round(r(3, MAX_DOTS)),
      spread: Math.round(r(60, 135)),
      hue: Math.round(r(0, 360)),
    });
    pickShape((['circle', 'square', 'diamond'] as Shape[])[Math.floor(Math.random() * 3)]);
  };

  const burst = () => {
    v.spread.value = withSpring(Math.min(spread * 1.6, 145), { damping: 4, stiffness: 140 }, () => {
      v.spread.value = withSpring(spread, { damping: 6 });
    });
  };

  return (
    <LinearGradient colors={theme.bg} style={styles.fill}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.fill} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Text style={styles.title}>Pulse</Text>
          <Text style={styles.subtitle}>tap, slide, play</Text>
        </View>

        <Pressable onPress={() => { tap(); burst(); }} style={styles.stage}>
          <View style={styles.origin}>
            <Core v={v} />
            {Array.from({ length: MAX_DOTS }, (_, i) => (
              <Dot key={i} index={i} v={v} />
            ))}
          </View>
        </Pressable>

        <ScrollView style={styles.fill} contentContainerStyle={styles.panel} showsVerticalScrollIndicator={false}>
          <View style={styles.row}>
            <Pressable
              onPress={() => { tap(); togglePlay(); }}
              style={({ pressed }) => [styles.bigButton, { backgroundColor: theme.accent }, pressed && styles.pressed]}
            >
              <Text style={styles.bigButtonText}>{playing ? 'Pause' : 'Play'}</Text>
            </Pressable>
            <Pressable
              onPress={() => { tap(); toggleReverse(); }}
              style={({ pressed }) => [styles.bigButton, styles.ghost, pressed && styles.pressed]}
            >
              <Text style={styles.ghostText}>{reversed ? '↻ Forward' : '↺ Reverse'}</Text>
            </Pressable>
            <Pressable
              onPress={() => { tap(); burst(); }}
              style={({ pressed }) => [styles.bigButton, styles.ghost, pressed && styles.pressed]}
            >
              <Text style={styles.ghostText}>✺ Burst</Text>
            </Pressable>
          </View>

          <View style={styles.card} key={sliderKey}>
            <Control label="Speed" value={speed} display={`${speed.toFixed(2)}×`} min={0.05} max={1.5} accent={theme.accent}
              onChange={(n) => { setSpeed(n); speedSV.value = n; }} />
            <Control label="Dots" value={count} display={`${count}`} min={1} max={MAX_DOTS} step={1} accent={theme.accent}
              onChange={(n) => { setCount(n); v.count.value = withSpring(n); }} />
            <Control label="Size" value={size} display={`${Math.round(size)}`} min={6} max={44} accent={theme.accent}
              onChange={(n) => { setSize(n); v.size.value = n; }} />
            <Control label="Spread" value={spread} display={`${Math.round(spread)}`} min={40} max={140} accent={theme.accent}
              onChange={(n) => { setSpread(n); v.spread.value = n; }} />
            <Control label="Color" value={hue} display={`${Math.round(hue)}°`} min={0} max={360} accent={hslToHex(hue, 0.9, 0.64)}
              onChange={(n) => { setHue(n); v.hue.value = n; }} />
          </View>

          <Text style={styles.section}>Shape</Text>
          <View style={styles.chips}>
            {(['circle', 'square', 'diamond'] as Shape[]).map((s) => (
              <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} active={shape === s} accent={theme.accent} onPress={() => pickShape(s)} />
            ))}
          </View>

          <Text style={styles.section}>Theme</Text>
          <View style={styles.chips}>
            {THEMES.map((t, i) => (
              <Chip key={t.name} label={t.name} active={themeIdx === i} accent={t.accent} onPress={() => pickTheme(i)} />
            ))}
          </View>

          <View style={[styles.row, { marginTop: 18 }]}>
            <Pressable onPress={() => { tap(); randomize(); }}
              style={({ pressed }) => [styles.bigButton, styles.ghost, pressed && styles.pressed]}>
              <Text style={styles.ghostText}>🎲 Randomize</Text>
            </Pressable>
            <Pressable onPress={() => { tap(); apply({ ...DEFAULTS, hue: theme.hue }); pickShape('circle'); }}
              style={({ pressed }) => [styles.bigButton, styles.ghost, pressed && styles.pressed]}>
              <Text style={styles.ghostText}>Reset</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Screen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 8 },
  title: { color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: 'rgba(255,255,255,0.55)', fontSize: 15, marginTop: 2 },
  stage: { height: STAGE, alignItems: 'center', justifyContent: 'center' },
  origin: { width: 0, height: 0 },
  abs: { position: 'absolute', left: 0, top: 0 },
  core: { shadowOpacity: 0.9, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  dot: {
    position: 'absolute',
    left: 0,
    top: 0,
    shadowOpacity: 0.8,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  panel: { paddingHorizontal: 20, paddingBottom: 48 },
  row: { flexDirection: 'row', gap: 10 },
  bigButton: { flex: 1, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bigButtonText: { color: '#12091a', fontSize: 16, fontWeight: '700' },
  ghost: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  ghostText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.85 },
  card: {
    marginTop: 16,
    padding: 16,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 6,
  },
  control: {},
  controlHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '600' },
  value: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  slider: { width: '100%', height: 36 },
  section: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 20,
    marginBottom: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  chipText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  chipTextActive: { color: '#12091a' },
});
