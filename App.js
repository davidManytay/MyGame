import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, StatusBar, SafeAreaView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useFonts,
  Orbitron_400Regular,
  Orbitron_700Bold,
  Orbitron_900Black,
} from '@expo-google-fonts/orbitron';
import * as SplashScreen from 'expo-splash-screen';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

SplashScreen.preventAutoHideAsync();

import HomeScreen from './app/screens/HomeScreen';
import GameScreen from './app/screens/GameScreen';
import GameOverScreen from './app/screens/GameOverScreen';
import { COLORS } from './app/styles/theme';

const HIGH_SCORE_KEY = '@pulse_high_score';

// More stable URLs for the game's Cyberpunk/Pulse aesthetic
const AUDIO_URLS = {
  MENU: 'https://raw.githubusercontent.com/the-gemini-cli/assets/main/pulse-menu.mp3', 
  GAME: 'https://raw.githubusercontent.com/the-gemini-cli/assets/main/pulse-game.mp3', 
  GAME_OVER: 'https://raw.githubusercontent.com/the-gemini-cli/assets/main/pulse-gameover.mp3',
};

// Fallback to previous stable URLs if above ones are missing
const FALLBACK_URLS = {
  MENU: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
  GAME: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
  GAME_OVER: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
};

export default function App() {
  const [screen, setScreen] = useState('home'); 
  const [lastScore, setLastScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isNewHigh, setIsNewHigh] = useState(false);
  const [gameKey, setGameKey] = useState(0); 
  const [isMuted, setIsMuted] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    Orbitron_400Regular,
    Orbitron_700Bold,
    Orbitron_900Black,
  });

  // Background Music Player
  const player = useAudioPlayer(isMuted ? null : FALLBACK_URLS.MENU);
  
  // Load high score from storage
  useEffect(() => {
    AsyncStorage.getItem(HIGH_SCORE_KEY).then((val) => {
      if (val !== null) setHighScore(parseInt(val, 10));
    });
  }, []);

  // Handle Music Switching
  useEffect(() => {
    if (isMuted) {
      player.pause();
      return;
    }

    let url = FALLBACK_URLS.MENU;
    let shouldLoop = true;
    let volume = 0.35;

    if (screen === 'game') {
      url = FALLBACK_URLS.GAME;
      volume = 0.45;
    } else if (screen === 'gameover') {
      url = FALLBACK_URLS.GAME_OVER;
      shouldLoop = false;
      volume = 0.5;
    }

    player.replace(url);
    player.loop = shouldLoop;
    player.volume = volume;
    player.play();
  }, [screen, isMuted]);

  const toggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  const handleGameOver = async (score) => {
    setLastScore(score);
    let newHigh = false;
    if (score > highScore) {
      setHighScore(score);
      setIsNewHigh(true);
      newHigh = true;
      await AsyncStorage.setItem(HIGH_SCORE_KEY, String(score));
    } else {
      setIsNewHigh(false);
    }
    setScreen('gameover');
  };

  const handleRestart = () => {
    setGameKey((k) => k + 1); // remount GameScreen fresh
    setScreen('game');
  };

  const handleHome = () => {
    setScreen('home');
  };

  const handleStart = () => {
    setGameKey((k) => k + 1);
    setScreen('game');
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {screen === 'home' && (
        <HomeScreen
          onStart={handleStart}
          highScore={highScore}
          isMuted={isMuted}
          onToggleMute={toggleMute}
        />
      )}

      {screen === 'game' && (
        <GameScreen key={gameKey} onGameOver={handleGameOver} />
      )}

      {screen === 'gameover' && (
        <GameOverScreen
          score={lastScore}
          highScore={highScore}
          isNewHigh={isNewHigh}
          onRestart={handleRestart}
          onHome={handleHome}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
});
