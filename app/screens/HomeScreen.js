import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableWithoutFeedback,
  Dimensions,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { COLORS, FONTS, SIZES } from '../styles/theme';

const { width, height } = Dimensions.get('window');

export default function HomeScreen({ onStart, highScore, isMuted, onToggleMute }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;
  const ringAnim = useRef(new Animated.Value(SIZES.heartRadius + 2)).current;
  const blinkAnim = useRef(new Animated.Value(1)).current;
  const titleSlide = useRef(new Animated.Value(-60)).current;
  const titleFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Handle keyboard input for PC
    const handleKeyPress = (event) => {
      if (event.code === 'Space') {
        event.preventDefault();
        onStart();
      }
    };

    // Add keyboard listener
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', handleKeyPress);
    }

    // Entrance animation
    Animated.parallel([
      Animated.timing(titleSlide, { toValue: 0, duration: 700, useNativeDriver: true }),
      Animated.timing(titleFade, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]).start();

    // Heartbeat pulse loop
    const doPulse = () => {
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.18, duration: 120, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.94, duration: 120, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 100, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start(() => setTimeout(doPulse, 600));
    };
    doPulse();

    // Glow breathe
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.4, duration: 900, useNativeDriver: true }),
      ])
    ).start();

    // Demo ring
    const doRing = () => {
      ringAnim.setValue(SIZES.heartRadius + 2);
      Animated.timing(ringAnim, {
        toValue: SIZES.ringEndRadius,
        duration: 1100,
        useNativeDriver: false,
      }).start(() => setTimeout(doRing, 300));
    };
    doRing();

    // Blink "TAP TO START"
    Animated.loop(
      Animated.sequence([
        Animated.timing(blinkAnim, { toValue: 0.15, duration: 600, useNativeDriver: true }),
        Animated.timing(blinkAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    ).start();

    // Cleanup keyboard listener
    return () => {
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', handleKeyPress);
      }
    };
  }, [onStart]);

  const ringOpacity = ringAnim.interpolate({
    inputRange: [SIZES.heartRadius + 2, SIZES.ringEndRadius],
    outputRange: [0.9, 0],
  });

  return (
    <TouchableWithoutFeedback onPress={onStart}>
      <View style={styles.container}>
        {/* Background grid */}
        <View style={styles.gridOverlay} pointerEvents="none" />

        {/* Mute Button */}
        <TouchableOpacity 
          style={styles.muteButton} 
          onPress={onToggleMute}
          activeOpacity={0.7}
        >
          <Text style={styles.muteIcon}>{isMuted ? '🔇' : '🔊'}</Text>
        </TouchableOpacity>

        {/* Title */}
        <Animated.View
          style={[
            styles.titleContainer,
            { opacity: titleFade, transform: [{ translateY: titleSlide }] },
          ]}
        >
          <Text style={styles.titleSmall}>— ONE LIFE · ONE BUTTON —</Text>
          <Text style={styles.title}>PULSE</Text>
          <Text style={styles.subtitle}>SURVIVE THE BEAT</Text>
        </Animated.View>

        {/* Heart area */}
        <View style={styles.heartArea}>
          {/* Ring */}
          <Animated.View
            style={[
              styles.ring,
              {
                width: Animated.multiply(ringAnim, 2),
                height: Animated.multiply(ringAnim, 2),
                borderRadius: ringAnim,
                opacity: ringOpacity,
              },
            ]}
          />
          {/* Glow */}
          <Animated.View
            style={[styles.heartGlow, { opacity: glowAnim }]}
          />
          {/* Heart */}
          <Animated.View
            style={[styles.heart, { transform: [{ scale: pulseAnim }] }]}
          >
            <Text style={styles.heartEmoji}>🫀</Text>
          </Animated.View>
        </View>

        {/* High Score */}
        {highScore > 0 && (
          <View style={styles.highScoreBox}>
            <Text style={styles.highScoreLabel}>BEST</Text>
            <Text style={styles.highScoreValue}>{highScore}</Text>
          </View>
        )}

        {/* Tap prompt */}
        <Animated.Text style={[styles.tapText, { opacity: blinkAnim }]}>
          TAP ANYWHERE TO START
        </Animated.Text>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instrLine}>☝ Tap when the ring closes on the heart</Text>
          <Text style={styles.instrLine}>💀 One miss = Game Over</Text>
          <Text style={styles.instrLine}>⚡ It gets faster…</Text>
          <Text style={styles.instrLine}>⌨️ Or press SPACEBAR on PC</Text>
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteButton: {
    position: 'absolute',
    top: 50,
    right: 30,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white08,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    borderWidth: 1,
    borderColor: COLORS.white15,
  },
  muteIcon: {
    fontSize: 20,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.03,
    backgroundColor: 'transparent',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  titleSmall: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: COLORS.accent,
    letterSpacing: 3,
    marginBottom: 8,
  },
  title: {
    fontFamily: FONTS.title,
    fontSize: 72,
    color: COLORS.white,
    letterSpacing: 12,
    textShadowColor: COLORS.heart,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 24,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.white40,
    letterSpacing: 6,
    marginTop: 4,
  },
  heartArea: {
    width: SIZES.ringEndRadius * 2 + 20,
    height: SIZES.ringEndRadius * 2 + 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  ring: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: COLORS.ring,
    backgroundColor: 'transparent',
  },
  heartGlow: {
    position: 'absolute',
    width: SIZES.heartRadius * 2.4,
    height: SIZES.heartRadius * 2.4,
    borderRadius: SIZES.heartRadius * 1.2,
    backgroundColor: COLORS.heartGlow,
  },
  heart: {
    width: SIZES.heartRadius * 2,
    height: SIZES.heartRadius * 2,
    borderRadius: SIZES.heartRadius,
    backgroundColor: COLORS.heart,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.heart,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 20,
    elevation: 20,
  },
  heartEmoji: {
    fontSize: 40,
  },
  highScoreBox: {
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 8,
    backgroundColor: COLORS.accentGlow,
  },
  highScoreLabel: {
    fontFamily: FONTS.regular,
    fontSize: 9,
    color: COLORS.accent,
    letterSpacing: 4,
  },
  highScoreValue: {
    fontFamily: FONTS.bold,
    fontSize: 28,
    color: COLORS.accent,
  },
  tapText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.heart,
    letterSpacing: 4,
    marginBottom: 32,
  },
  instructions: {
    alignItems: 'center',
    gap: 6,
    position: 'absolute',
    bottom: 50,
  },
  instrLine: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: COLORS.white40,
    letterSpacing: 1,
  },
});
