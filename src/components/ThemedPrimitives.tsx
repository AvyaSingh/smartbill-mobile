import { Pressable as NativePressable, ScrollView as NativeScrollView, StyleSheet, Text as NativeText, TextInput as NativeTextInput, View as NativeView } from 'react-native';
import type { PressableProps, PressableStateCallbackType, ScrollViewProps, StyleProp, TextInputProps, TextProps, ViewProps } from 'react-native';
import { darkPalette, useAppTheme } from '../ThemeContext';

const white = new Set(['#fff', '#ffffff']);
const raised = new Set(['#f8fafc', '#fafbfd', '#fbfcff', '#fcfcff', '#f2f4f7', '#f5f5fa']);
const canvas = new Set(['#f7f8fc', '#f7f9fc']);
const strong = new Set(['#111827', '#101b32', '#14264a', '#173052', '#344054', '#334a6b', '#344a68', '#102044', '#0f172a', '#1d2939']);
const muted = new Set(['#667085', '#71809a', '#526582', '#435675', '#475467', '#98a2b3', '#8995a8', '#8094ad', '#68758a', '#6c788b']);
const borders = new Set(['#e6eaf2', '#e1e6ee', '#e2e7ef', '#dee4ed', '#dce3ed', '#d7ddea', '#e7ebf1', '#eef1f5', '#eef0f5', '#ebeef4', '#eaecf0', '#d0d5dd']);
const softPrimary = new Set(['#eef1ff', '#eeeafe', '#eee9ff', '#e5f2ff', '#e6f3ff']);
const normalized = (value: unknown) => typeof value === 'string' ? value.toLowerCase() : value;

function themedStyle<T>(style: StyleProp<T>, isDark: boolean): StyleProp<T> {
  if (!isDark || !style) return style;
  const flat = StyleSheet.flatten(style) as Record<string, unknown> | undefined;
  if (!flat) return style;
  const next = { ...flat };
  const background = normalized(next.backgroundColor);
  const color = normalized(next.color);
  if (white.has(background as string)) next.backgroundColor = darkPalette.surface;
  else if (raised.has(background as string)) next.backgroundColor = darkPalette.surfaceRaised;
  else if (canvas.has(background as string)) next.backgroundColor = darkPalette.canvas;
  else if (softPrimary.has(background as string)) next.backgroundColor = '#1B2E55';
  if (strong.has(color as string)) next.color = darkPalette.text;
  else if (muted.has(color as string)) next.color = darkPalette.muted;
  if (borders.has(normalized(next.borderColor) as string)) next.borderColor = darkPalette.line;
  if (borders.has(normalized(next.borderBottomColor) as string)) next.borderBottomColor = darkPalette.line;
  if (borders.has(normalized(next.borderTopColor) as string)) next.borderTopColor = darkPalette.line;
  return next as StyleProp<T>;
}

export function View({ style, ...props }: ViewProps) { const { isDark } = useAppTheme(); return <NativeView {...props} style={themedStyle(style, isDark)} />; }
export function Text({ style, ...props }: TextProps) { const { isDark } = useAppTheme(); return <NativeText {...props} style={[isDark && { color: darkPalette.text }, themedStyle(style, isDark)]} />; }
export function TextInput({ style, placeholderTextColor, ...props }: TextInputProps) { const { isDark } = useAppTheme(); return <NativeTextInput {...props} placeholderTextColor={isDark ? darkPalette.muted : placeholderTextColor} style={[isDark && { color: darkPalette.text }, themedStyle(style, isDark)]} />; }
export function Pressable({ style, ...props }: PressableProps) { const { isDark } = useAppTheme(); const nextStyle = typeof style === 'function' ? (state: PressableStateCallbackType) => themedStyle(style(state), isDark) : themedStyle(style, isDark); return <NativePressable {...props} style={nextStyle} />; }
export function ScrollView({ style, contentContainerStyle, ...props }: ScrollViewProps) { const { isDark } = useAppTheme(); return <NativeScrollView {...props} style={themedStyle(style, isDark)} contentContainerStyle={themedStyle(contentContainerStyle, isDark)} />; }
