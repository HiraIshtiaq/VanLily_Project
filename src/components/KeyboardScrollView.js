import { useCallback, useEffect, useRef } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MARGIN = 28;

export default function KeyboardScrollView({
  style,
  contentContainerStyle,
  bottomInset = false,
  children,
  ...props
}) {
  const insets = useSafeAreaInsets();
  const boxRef = useRef(null);
  const scrollRef = useRef(null);
  const offsetRef = useRef(0);
  const keyboardOpenRef = useRef(false);

  const hasFocusRef = useRef(false);
  const timerRef = useRef(null);

  const revealField = useCallback(() => {
    clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      const field = TextInput.State.currentlyFocusedInput?.();
      const box = boxRef.current;
      if (!keyboardOpenRef.current || !hasFocusRef.current) return;
      if (!field?.measureInWindow || !box) return;

      box.measureInWindow((boxX, boxTop, boxWidth, boxHeight) => {
        field.measureInWindow((x, top, width, height) => {
          const above = top - MARGIN - boxTop;
          const below = top + height + MARGIN - (boxTop + boxHeight);

          let move = 0;
          if (above < 0) move = above;
          else if (below > 0) move = Math.min(below, above);

          if (Math.abs(move) < 1) return;
          scrollRef.current?.scrollTo({
            y: Math.max(0, offsetRef.current + move),
            animated: true,
          });
        });
      });
    }, 80);
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => {
      keyboardOpenRef.current = true;
      revealField();
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      keyboardOpenRef.current = false;
    });
    return () => {
      show.remove();
      hide.remove();
      clearTimeout(timerRef.current);
    };
  }, [revealField]);

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, style]}>
      <View
        ref={boxRef}
        collapsable={false}
        style={styles.fill}
        onLayout={revealField}
        onFocus={() => {
          hasFocusRef.current = true;
          revealField();
        }}
        onBlur={() => {
          hasFocusRef.current = false;
        }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          {...props}
          ref={scrollRef}
          contentContainerStyle={contentContainerStyle}
          scrollEventThrottle={16}
          onScroll={(event) => {
            offsetRef.current = event.nativeEvent.contentOffset.y;
          }}
          onContentSizeChange={revealField}
        >
          {children}
          {bottomInset ? <View style={{ height: insets.bottom }} /> : null}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
