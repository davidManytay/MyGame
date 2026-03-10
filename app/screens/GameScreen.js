import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableWithoutFeedback,
  Dimensions,
  Platform,
  Keyboard,
} from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { COLORS, FONTS, SIZES } from '../styles/theme';

const { width, height } = Dimensions.get('window');

const SFX_URLS = {
  HEARTBEAT: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  KO: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
};

// Beat interval schedule: starts at 1200ms, gets faster
const getBeatInterval = (score) => {
  const minInterval = 550;
  const startInterval = 1200;
  const decay = Math.floor(score / 3);
  return Math.max(minInterval, startInterval - decay * 40);
};

const FEEDBACK_DURATION = 500; // ms to show feedback text

export default function GameScreen({ onGameOver }) {
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState(null); // 'PERFECT' | 'GOOD' | 'MISS' | null
  const [combo, setCombo] = useState(0);
  const [beatInterval, setBeatInterval] = useState(1200);

  // Sound Players
  const heartbeatPlayer = useAudioPlayer(SFX_URLS.HEARTBEAT);
  const koPlayer = useAudioPlayer(SFX_URLS.KO);

  useEffect(() => {
    heartbeatPlayer.volume = 0.6;
    koPlayer.volume = 0.8;
  }, []);

  // Animated values
  const ringRadius = useRef(new Animated.Value(SIZES.heartRadius + 2)).current;
  const heartScale = useRef(new Animated.Value(1)).current;
  const heartGlow = useRef(new Animated.Value(0.5)).current;
  const screenFlash = useRef(new Animated.Value(0)).current;
  const feedbackOpacity = useRef(new Animated.Value(0)).current;
  const feedbackScale = useRef(new Animated.Value(0.5)).current;
  const comboScale = useRef(new Animated.Value(1)).current;
  const ringColor = useRef(new Animated.Value(0)).current; // 0=normal, 1=danger

  // Refs for game state (avoid stale closures in callbacks)
  const beatStartTime = useRef(null);
  const currentInterval = useRef(1200);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const gameActive = useRef(true);
  const ringAnimation = useRef(null);
  const feedbackTimer = useRef(null);
  const beatTimer = useRef(null);

  const fireFlash = (color) => {
    screenFlash.setValue(1);
    Animated.timing(screenFlash, {
      toValue: 0,
      duration: 350,
      useNativeDriver: true,
    }).start();
  };

  const playHeartbeat = () => {
    if (heartbeatPlayer) {
      heartbeatPlayer.seekTo(0);
      heartbeatPlayer.play();
    }
  };

  const playKO = () => {
    if (koPlayer) {
      koPlayer.seekTo(0);
      koPlayer.play();
    }
  };

  const doHeartBeat = () => {
    Animated.sequence([
      Animated.timing(heartScale, { toValue: 1.25, duration: 80, useNativeDriver: true }),
      Animated.timing(heartScale, { toValue: 0.92, duration: 80, useNativeDriver: true }),
      Animated.timing(heartScale, { toValue: 1.12, duration: 70, useNativeDriver: true }),
      Animated.timing(heartScale, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
    Animated.sequence([
      Animated.timing(heartGlow, { toValue: 1, duration: 120, useNativeDriver: true }),
      Animated.timing(heartGlow, { toValue: 0.5, duration: 300, useNativeDriver: true }),
    ]).start();
  };

  const showFeedback = (type) => {
    setFeedback(type);
    feedbackOpacity.setValue(1);
    feedbackScale.setValue(0.6);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    Animated.parallel([
      Animated.spring(feedbackScale, {
        toValue: 1,
        friction: 4,
        tension: 200,
        useNativeDriver: true,
      }),
    ]).start();
    feedbackTimer.current = setTimeout(() => {
      Animated.timing(feedbackOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setFeedback(null));
    }, FEEDBACK_DURATION);
  };

  const animateCombo = () => {
    comboScale.setValue(1.4);
    Animated.spring(comboScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const startBeatCycle = useCallback(() => {
    if (!gameActive.current) return;

    beatStartTime.current = Date.now();
    ringRadius.setValue(SIZES.heartRadius + 2);

    // Cancel previous ring animation
    if (ringAnimation.current) ringAnimation.current.stop();

    const interval = currentInterval.current;
    ringAnimation.current = Animated.timing(ringRadius, {
      toValue: SIZES.ringEndRadius,
      duration: interval,
      useNativeDriver: false,
    });
    ringAnimation.current.start(({ finished }) => {
      if (finished && gameActive.current) {
        // Ring reached end without a tap = MISS
        handleMiss();
      }
    });

    // Schedule next beat after interval
    beatTimer.current = setTimeout(() => {
      if (gameActive.current) startBeatCycle();
    }, interval + 100);
  }, []);

  const handleMiss = useCallback(() => {
    if (!gameActive.current) return;
    gameActive.current = false;

    playKO();
    showFeedback('MISS');
    fireFlash(COLORS.heart);

    // Heartbeat stops — flatline shake
    Animated.sequence([
      Animated.timing(heartScale, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(heartScale, { toValue: 0.8, duration: 100, useNativeDriver: true }),
      Animated.timing(heartScale, { toValue: 1.1, duration: 100, useNativeDriver: true }),
      Animated.timing(heartScale, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();

    if (beatTimer.current) clearTimeout(beatTimer.current);
    if (ringAnimation.current) ringAnimation.current.stop();

    setTimeout(() => {
      onGameOver(scoreRef.current);
    }, 900);
  }, [onGameOver]);

  const handleTap = useCallback(() => {
    if (!gameActive.current) return;
    if (!beatStartTime.current) return;

    const elapsed = Date.now() - beatStartTime.current;
    const interval = currentInterval.current;
    const progress = elapsed / interval; // 0 → 1

    // Perfect window: ring is between 80–95% of its travel
    // Good window: ring is between 70–100%
    const PERFECT_LOW = 0.75;
    const PERFECT_HIGH = 0.97;
    const GOOD_LOW = 0.60;
    const GOOD_HIGH = 1.0;

    let hitType = null;
    if (progress >= PERFECT_LOW && progress <= PERFECT_HIGH) {
      hitType = 'PERFECT';
    } else if (progress >= GOOD_LOW && progress <= GOOD_HIGH) {
      hitType = 'GOOD';
    }

    if (hitType) {
      playHeartbeat();
      // Cancel current ring, stop timer
      if (ringAnimation.current) ringAnimation.current.stop();
      if (beatTimer.current) clearTimeout(beatTimer.current);

      const newScore = scoreRef.current + (hitType === 'PERFECT' ? 2 : 1);
      const newCombo = comboRef.current + 1;
      scoreRef.current = newScore;
      comboRef.current = newCombo;
      setScore(newScore);
      setCombo(newCombo);
      animateCombo();
      doHeartBeat();
      showFeedback(hitType);
      fireFlash(hitType === 'PERFECT' ? COLORS.success : COLORS.accent);

      // Update interval based on new score
      const newInterval = getBeatInterval(newScore);
      currentInterval.current = newInterval;
      setBeatInterval(newInterval);

      // Start next beat
      beatTimer.current = setTimeout(() => {
        if (gameActive.current) startBeatCycle();
      }, 300);
    } else {
      // Tapped too early = instant death
      handleMiss();
    }
  }, [handleMiss, startBeatCycle]);

  useEffect(() => {
    // Handle keyboard input for PC
    const handleKeyPress = (event) => {
      if (event.code === 'Space') {
        event.preventDefault();
        handleTap();
      }
    };

    // Add keyboard listener
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', handleKeyPress);
    }

    // Short delay before first beat
    const startTimer = setTimeout(() => {
      startBeatCycle();
    }, 800);

    return () => {
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', handleKeyPress);
      }
      gameActive.current = false;
      clearTimeout(startTimer);
      if (beatTimer.current) clearTimeout(beatTimer.current);
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
      if (ringAnimation.current) ringAnimation.current.stop();
    };
  }, []);

  const ringOpacity = ringRadius.interpolate({
    inputRange: [SIZES.heartRadius + 2, SIZES.ringEndRadius],
    outputRange: [1, 0.05],
  });

  const ringBorderColor = ringRadius.interpolate({
    inputRange: [
      SIZES.heartRadius + 2,
      SIZES.ringEndRadius * 0.55,
      SIZES.ringEndRadius * 0.75,
      SIZES.ringEndRadius,
    ],
    outputRange: [COLORS.ring, COLORS.ringFast, COLORS.heart, COLORS.ring],
  });

  const flashColor = screenFlash.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(0,0,0,0)', feedback === 'MISS' ? 'rgba(255,45,85,0.25)' : 'rgba(0,229,255,0.12)'],
  });

  const getFeedbackColor = () => {
    switch (feedback) {
      case 'PERFECT': return COLORS.success;
      case 'GOOD': return COLORS.accent;
      case 'MISS': return COLORS.heart;
      default: return COLORS.white;
    }
  };

  const speedLabel = beatInterval <= 650
    ? '⚡ LIGHTNING'
    : beatInterval <= 800
    ? '🔥 FAST'
    : beatInterval <= 1000
    ? '💨 QUICK'
    : '🫀 STEADY';

  return (
    <TouchableWithoutFeedback onPress={handleTap}>
      <View style={styles.container}>
        {/* Screen flash overlay */}
        <Animated.View
          style={[StyleSheet.absoluteFillObject, { backgroundColor: flashColor }]}
          pointerEvents="none"
        />

        {/* Top HUD */}
        <View style={styles.hud}>
          <View style={styles.hudItem}>
            <Text style={styles.hudLabel}>SCORE</Text>
            <Text style={styles.hudValue}>{score}</Text>
          </View>
          <View style={styles.speedBadge}>
            <Text style={styles.speedText}>{speedLabel}</Text>
          </View>
          <View style={[styles.hudItem, { alignItems: 'flex-end' }]}>
            <Text style={styles.hudLabel}>COMBO</Text>
            <Animated.Text style={[styles.hudValue, styles.comboValue, { transform: [{ scale: comboScale }] }]}>
              ×{combo}
            </Animated.Text>
          </View>
        </View>

        {/* Heartbeat area */}
        <View style={styles.heartArea}>
          {/* Outer decorative rings (static) */}
          <View style={[styles.staticRing, { width: 260, height: 260, borderRadius: 130, borderColor: COLORS.white08 }]} />
          <View style={[styles.staticRing, { width: 220, height: 220, borderRadius: 110, borderColor: COLORS.white08 }]} />

          {/* Active ring */}
          <Animated.View
            style={[
              styles.ring,
              {
                width: Animated.multiply(ringRadius, 2),
                height: Animated.multiply(ringRadius, 2),
                borderRadius: ringRadius,
                opacity: ringOpacity,
                borderColor: ringBorderColor,
              },
            ]}
          />

          {/* Heart glow */}
          <Animated.View style={[styles.heartGlow, { opacity: heartGlow }]} />

          {/* Heart */}
          <Animated.View style={[styles.heart, { transform: [{ scale: heartScale }] }]}>
            <Text style={styles.heartEmoji}>🫀</Text>
          </Animated.View>
        </View>

        {/* Feedback text */}
        {feedback && (
          <Animated.View
            style={[
              styles.feedbackContainer,
              { opacity: feedbackOpacity, transform: [{ scale: feedbackScale }] },
            ]}
            pointerEvents="none"
          >
            <Text style={[styles.feedbackText, { color: getFeedbackColor() }]}>
              {feedback}
            </Text>
          </Animated.View>
        )}

        {/* Bottom tap hint */}
        <View style={styles.bottomHint}>
          <Text style={styles.hintText}>TAP WHEN THE RING CLOSES</Text>
          <Text style={styles.hintTextAlt}>or press SPACEBAR</Text>
          <View style={styles.lifeIndicator}>
            <View style={styles.lifeDot} />
            <Text style={styles.lifeText}>ONE LIFE</Text>
          </View>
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
  hud: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  hudItem: {
    alignItems: 'flex-start',
    minWidth: 80,
  },
  hudLabel: {
    fontFamily: FONTS.regular,
    fontSize: 9,
    color: COLORS.white40,
    letterSpacing: 3,
  },
  hudValue: {
    fontFamily: FONTS.bold,
    fontSize: 32,
    color: COLORS.white,
  },
  comboValue: {
    color: COLORS.accent,
    textShadowColor: COLORS.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  speedBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: COLORS.white08,
    borderWidth: 1,
    borderColor: COLORS.white15,
  },
  speedText: {
    fontFamily: FONTS.regular,
    fontSize: 9,
    color: COLORS.white70,
    letterSpacing: 2,
  },
  heartArea: {
    width: 300,
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staticRing: {
    position: 'absolute',
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  ring: {
    position: 'absolute',
    borderWidth: 3,
    backgroundColor: 'transparent',
    shadowColor: COLORS.heart,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 12,
  },
  heartGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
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
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 24,
  },
  heartEmoji: {
    fontSize: 38,
  },
  feedbackContainer: {
    position: 'absolute',
    alignSelf: 'center',
    top: height * 0.62,
  },
  feedbackText: {
    fontFamily: FONTS.title,
    fontSize: 28,
    letterSpacing: 6,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
  bottomHint: {
    position: 'absolute',
    bottom: 60,
    alignItems: 'center',
  },
  hintText: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: COLORS.white40,
    letterSpacing: 3,
    marginBottom: 4,
  },
  hintTextAlt: {
    fontFamily: FONTS.regular,
    fontSize: 9,
    color: COLORS.white25,
    letterSpacing: 2,
    marginBottom: 12,
  },
  lifeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lifeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.heart,
    shadowColor: COLORS.heart,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  lifeText: {
    fontFamily: FONTS.regular,
    fontSize: 9,
    color: COLORS.heart,
    letterSpacing: 3,
  },
});
