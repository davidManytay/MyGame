import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { COLORS, FONTS } from '../styles/theme';

const { width } = Dimensions.get('window');

export default function GameOverScreen({ score, highScore, isNewHigh, onRestart, onHome }) {
  const lineAnim = useRef(new Animated.Value(0)).current;
  const titleFade = useRef(new Animated.Value(0)).current;
  const titleScale = useRef(new Animated.Value(1.4)).current;
  const scoreFade = useRef(new Animated.Value(0)).current;
  const scoreTranslate = useRef(new Animated.Value(30)).current;
  const btnFade = useRef(new Animated.Value(0)).current;
  const newHighPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Handle keyboard input for PC
    const handleKeyPress = (event) => {
      if (event.code === 'Space') {
        event.preventDefault();
        onRestart();
      } else if (event.code === 'Escape') {
        event.preventDefault();
        onHome();
      }
    };

    // Add keyboard listener
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', handleKeyPress);
    }

    // Flatline sweep
    Animated.timing(lineAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: false,
    }).start(() => {
      // Title appears
      Animated.parallel([
        Animated.timing(titleFade, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(titleScale, { toValue: 1, friction: 5, useNativeDriver: true }),
      ]).start(() => {
        // Score slide in
        Animated.parallel([
          Animated.timing(scoreFade, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(scoreTranslate, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]).start(() => {
          // Buttons appear
          Animated.timing(btnFade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
        });
      });
    });

    if (isNewHigh) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(newHighPulse, { toValue: 1.08, duration: 500, useNativeDriver: true }),
          Animated.timing(newHighPulse, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      ).start();
    }

    // Cleanup keyboard listener
    return () => {
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', handleKeyPress);
      }
    };
  }, [isNewHigh, onRestart, onHome]);

  const lineWidth = lineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '80%'],
  });

  return (
    <View style={styles.container}>
      {/* Flatline */}
      <View style={styles.flatlineContainer}>
        <Animated.View style={[styles.flatline, { width: lineWidth }]} />
        <Text style={styles.flatlineLabel}>— FLATLINE —</Text>
      </View>

      {/* Title */}
      <Animated.View
        style={[
          styles.titleContainer,
          { opacity: titleFade, transform: [{ scale: titleScale }] },
        ]}
      >
        <Text style={styles.title}>GAME</Text>
        <Text style={styles.titleRed}>OVER</Text>
      </Animated.View>

      {/* Score block */}
      <Animated.View
        style={[
          styles.scoreBlock,
          { opacity: scoreFade, transform: [{ translateY: scoreTranslate }] },
        ]}
      >
        <View style={styles.scoreRow}>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>BEATS SURVIVED</Text>
            <Text style={styles.scoreValue}>{score}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>BEST</Text>
            <Animated.Text
              style={[
                styles.scoreValue,
                styles.bestValue,
                isNewHigh && { transform: [{ scale: newHighPulse }] },
              ]}
            >
              {highScore}
            </Animated.Text>
          </View>
        </View>

        {isNewHigh && (
          <View style={styles.newHighBadge}>
            <Text style={styles.newHighText}>✦ NEW HIGH SCORE ✦</Text>
          </View>
        )}
      </Animated.View>

      {/* Message */}
      <Text style={styles.deathMessage}>
        {score === 0
          ? 'You never had a chance.'
          : score < 5
          ? 'The heart is fragile.'
          : score < 10
          ? 'Almost alive.'
          : score < 20
          ? 'A rhythm warrior.'
          : 'Legendary pulse.'}
      </Text>

      {/* Buttons */}
      <Animated.View style={[styles.buttons, { opacity: btnFade }]}>
        <TouchableOpacity style={styles.primaryBtn} onPress={onRestart} activeOpacity={0.75}>
          <Text style={styles.primaryBtnText}>↺  BEAT AGAIN</Text>
          <Text style={styles.btnHint}>[SPACEBAR]</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onHome} activeOpacity={0.75}>
          <Text style={styles.secondaryBtnText}>MAIN MENU</Text>
          <Text style={styles.btnHintAlt}>[ESC]</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgDeep,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  flatlineContainer: {
    alignItems: 'center',
    marginBottom: 4,
  },
  flatline: {
    height: 2,
    backgroundColor: COLORS.heart,
    shadowColor: COLORS.heart,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    marginBottom: 12,
  },
  flatlineLabel: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: COLORS.heart,
    letterSpacing: 6,
    opacity: 0.7,
  },
  titleContainer: {
    alignItems: 'center',
  },
  title: {
    fontFamily: FONTS.title,
    fontSize: 56,
    color: COLORS.white,
    letterSpacing: 14,
    lineHeight: 60,
  },
  titleRed: {
    fontFamily: FONTS.title,
    fontSize: 56,
    color: COLORS.heart,
    letterSpacing: 14,
    lineHeight: 60,
    textShadowColor: COLORS.heart,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  scoreBlock: {
    width: width * 0.8,
    borderWidth: 1,
    borderColor: COLORS.white15,
    borderRadius: 16,
    backgroundColor: COLORS.white08,
    padding: 24,
    alignItems: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  scoreItem: {
    alignItems: 'center',
    flex: 1,
  },
  scoreLabel: {
    fontFamily: FONTS.regular,
    fontSize: 8,
    color: COLORS.white40,
    letterSpacing: 3,
    marginBottom: 6,
  },
  scoreValue: {
    fontFamily: FONTS.title,
    fontSize: 48,
    color: COLORS.white,
  },
  bestValue: {
    color: COLORS.accent,
    textShadowColor: COLORS.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  divider: {
    width: 1,
    height: 60,
    backgroundColor: COLORS.white15,
  },
  newHighBadge: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: COLORS.accentGlow,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  newHighText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.accent,
    letterSpacing: 3,
  },
  deathMessage: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.white40,
    letterSpacing: 2,
    fontStyle: 'italic',
  },
  buttons: {
    width: width * 0.7,
    gap: 14,
    marginTop: 8,
  },
  primaryBtn: {
    backgroundColor: COLORS.heart,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: COLORS.heart,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 16,
    elevation: 16,
  },
  primaryBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.white,
    letterSpacing: 4,
  },
  btnHint: {
    fontFamily: FONTS.regular,
    fontSize: 9,
    color: COLORS.white70,
    marginTop: 4,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: COLORS.white15,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: COLORS.white08,
  },
  secondaryBtnText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.white70,
    letterSpacing: 4,
  },
  btnHintAlt: {
    fontFamily: FONTS.regular,
    fontSize: 9,
    color: COLORS.white40,
    marginTop: 4,
  },
});
