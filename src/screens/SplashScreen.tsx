import React, { Component, ReactNode, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Platform } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

interface SplashScreenProps {
  onFinish: () => void;
  isReturningUser?: boolean;
}

// Error boundary to gracefully catch any native video module issue
class VideoErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('Video playback warning, proceeding to next screen:', error);
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

const videoSource = require('../../assets/Shilpi_Splash_Intro.mp4');

const IntroVideoPlayer: React.FC<{ onEnd: () => void }> = ({ onEnd }) => {
  const [hasEnded, setHasEnded] = useState(false);
  const endedRef = useRef(false);

  const triggerEnd = useRef(() => {
    if (!endedRef.current) {
      endedRef.current = true;
      setHasEnded(true);
      onEnd();
    }
  }).current;

  const player = useVideoPlayer(videoSource, (p) => {
    try {
      p.loop = false;
      p.muted = true; // Essential for silent 1080x1920 MP4 to prevent ExoPlayer audio clock stall
      p.play();
    } catch (e) {
      console.warn('Player init error:', e);
      triggerEnd();
    }
  });

  useEffect(() => {
    let subEnd: any;
    let subStatus: any;
    try {
      subEnd = player.addListener('playToEnd', () => {
        triggerEnd();
      });
      subStatus = player.addListener('statusChange', ({ status, error }: any) => {
        if (status === 'error' || error) {
          console.warn('Video player error event:', error);
          triggerEnd();
        }
      });
      // Force play in case autoplay was deferred by platform
      player.play();
    } catch (e) {
      console.warn('Player setup error:', e);
      triggerEnd();
    }

    return () => {
      try {
        subEnd?.remove();
        subStatus?.remove();
      } catch {}
    };
  }, [player, triggerEnd]);

  if (hasEnded) {
    return null;
  }

  return (
    <VideoView
      style={StyleSheet.absoluteFill}
      player={player}
      nativeControls={false}
      contentFit="contain"
      surfaceType={Platform.OS === 'android' ? 'textureView' : 'surfaceView'}
    />
  );
};

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, isReturningUser = false }) => {
  const finishedRef = useRef(false);

  const attemptFinish = () => {
    if (!finishedRef.current) {
      finishedRef.current = true;
      onFinish();
    }
  };

  // Returning users get a shorter hold while data prefetches; fresh installs get the full intro
  useEffect(() => {
    const maxHoldMs = isReturningUser ? 2400 : 9000;
    const timer = setTimeout(() => {
      attemptFinish();
    }, maxHoldMs);
    return () => clearTimeout(timer);
  }, [isReturningUser]);

  return (
    <View style={styles.container}>
      <VideoErrorBoundary onError={attemptFinish}>
        <IntroVideoPlayer onEnd={attemptFinish} />
      </VideoErrorBoundary>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
