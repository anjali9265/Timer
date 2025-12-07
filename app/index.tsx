import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

const getInitialOrientation = () => {
  const { width, height } = Dimensions.get("window");
  return width > height ? "landscape" : "portrait";
};

export default function HomeScreen() {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const [initialTime, setInitialTime] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    getInitialOrientation()
  );

  const intervalRef = useRef<number | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const isLandscape = orientation === "landscape";
  const progress =
    initialTime > 0 ? ((initialTime - totalSeconds) / initialTime) * 100 : 0;
  const circleSize = isLandscape ? 240 : 320;
  const circleRadius = isLandscape ? 105 : 140;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const backgroundColor = flashAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["rgba(16, 2, 62, 0)", "rgba(255, 155, 48, 0.64)"],
  });

  const handleTimeChange = (
    type: "hours" | "minutes" | "seconds",
    value: string
  ) => {
    if (isRunning) return;

    const num = parseInt(value) || 0;
    let newHours = hours;
    let newMinutes = minutes;
    let newSeconds = seconds;

    if (type === "hours") newHours = Math.max(0, Math.min(23, num));
    if (type === "minutes") newMinutes = Math.max(0, Math.min(59, num));
    if (type === "seconds") newSeconds = Math.max(0, Math.min(59, num));

    const total = newHours * 3600 + newMinutes * 60 + newSeconds;
    setTotalSeconds(total);
    setInitialTime(0);
  };

  const handleStart = () => {
    if (totalSeconds > 0) {
      if (!isRunning && initialTime === 0) {
        setInitialTime(totalSeconds);
      }
      setIsRunning(!isRunning);
      setIsFinished(false);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsFinished(false);
    if (initialTime > 0) {
      setTotalSeconds(initialTime);
    } else {
      setTotalSeconds(0);
      setHours(0);
      setMinutes(0);
      setSeconds(0);
    }
  };

  useEffect(() => {
    const updateOrientation = () => {
      const { width, height } = Dimensions.get("window");
      setOrientation(width > height ? "landscape" : "portrait");
    };

    updateOrientation();
    const subscription = Dimensions.addEventListener(
      "change",
      updateOrientation
    );

    return () => subscription?.remove();
  }, []);

  useEffect(() => {
    if (isRunning) {
      activateKeepAwakeAsync();
    } else {
      deactivateKeepAwake();
    }

    return () => {
      deactivateKeepAwake();
    };
  }, [isRunning]);

  useEffect(() => {
    if (isFinished) {
      // Pulsing animation for the circle
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Flash background animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(flashAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: false,
          }),
          Animated.timing(flashAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: false,
          }),
        ])
      ).start();

      // Shake animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(shakeAnim, {
            toValue: 10,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: -10,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 10,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 0,
            duration: 100,
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Auto-stop animation after 10 seconds
      const timeout = setTimeout(() => {
        setIsFinished(false);
        pulseAnim.setValue(1);
        flashAnim.setValue(0);
        shakeAnim.setValue(0);
      }, 10000);

      return () => clearTimeout(timeout);
    } else {
      pulseAnim.setValue(1);
      flashAnim.setValue(0);
      shakeAnim.setValue(0);
    }
  }, [isFinished]);

  useEffect(() => {
    if (isRunning && totalSeconds > 0) {
      intervalRef.current = setInterval(() => {
        setTotalSeconds((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            playAlarm();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, totalSeconds]);

  useEffect(() => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    setHours(h);
    setMinutes(m);
    setSeconds(s);
  }, [totalSeconds]);

  const playAlarm = () => {
    console.log("Timer finished!");
    setIsFinished(true);
  };

  const styles = StyleSheet.create({
    backgroundImage: {
      flex: 1,
      width: "100%",
      height: "100%",
    },
    container: {
      flex: 1,
      flexDirection: isLandscape ? "row" : "column",
      gap: isLandscape ? 20 : 20,
      alignItems: "center",
      justifyContent: "center",
      padding: 16,
    },
    flashOverlay: {
      ...StyleSheet.absoluteFillObject,
      zIndex: isFinished ? 1 : -1,
    },
    card: {
      width: "100%",
      maxWidth: isLandscape ? 350 : 450,
      backgroundColor: "rgba(143, 96, 32, 0.29)",
      borderRadius: 24,
      padding: isLandscape ? 20 : 32,
      borderWidth: 1,
      borderColor: "rgba(255, 255, 255, 0.16)",
    },
    progressCard: {
      width: "100%",
      maxWidth: 450,
      alignItems: "center",
      marginBottom: isLandscape ? 0 : 32,
    },
    header: {
      alignItems: "center",
      marginBottom: isLandscape ? 16 : 32,
    },
    headerText: {
      fontSize: isLandscape ? 24 : 32,
      fontWeight: "bold",
      color: "#fff",
    },
    progressContainer: {
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
      height: circleSize,
      width: circleSize,
    },
    svg: {
      position: "absolute",
    },
    timeDisplay: {
      alignItems: "center",
      justifyContent: "center",
      zIndex: 10,
    },
    timeRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    timeInput: {
      fontSize: isLandscape ? 36 : 48,
      fontWeight: "bold",
      color: "#fff",
      textAlign: "center",
      width: 80,
      backgroundColor: "transparent",
    },
    timeText: {
      fontSize: isLandscape ? 36 : 48,
      fontWeight: "bold",
      color: "#fff",
      textAlign: "center",
      width: isLandscape ? 60 : 80,
    },
    timeSeparator: {
      fontSize: 48,
      fontWeight: "bold",
      color: "#fff",
      marginHorizontal: 4,
    },
    hint: {
      color: "rgba(255, 255, 255, 0.57)",
      fontSize: 14,
      marginTop: 8,
    },
    finishedText: {
      color: "#fff",
      fontSize: 24,
      fontWeight: "bold",
      marginTop: 12,
      textShadowColor: "rgba(255, 134, 48, 0.23)",
      textShadowOffset: { width: 0, height: 0 },
      textShadowRadius: 10,
    },
    controlsContainer: {
      flexDirection: "row",
      gap: 16,
      justifyContent: "center",
      marginBottom: 16,
      marginTop: 16,
    },
    startButton: {
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      paddingVertical: isLandscape ? 12 : 16,
      paddingHorizontal: isLandscape ? 24 : 32,
      borderRadius: 16,
      elevation: 4,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
    disabledButton: {
      opacity: 0.5,
    },
    startButtonText: {
      color: "#fff",
      fontSize: 24,
      fontWeight: "600",
    },
    resetButton: {
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      padding: isLandscape ? 12 : 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: "rgba(255, 255, 255, 0.3)",
      elevation: 4,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },
    resetButtonText: {
      color: "#fff",
      fontSize: 24,
      fontWeight: "600",
    },
  });

  return (
    <ImageBackground
      source={require("@/assets/images/bg.jpg")}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <Animated.View
        style={[styles.flashOverlay, { backgroundColor }]}
        pointerEvents="none"
      />
      <View style={styles.container}>
        {!isRunning && !isFinished && (
          <View style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.headerText}>⏱️ Timer</Text>
            </View>

            <View style={styles.progressContainer}>
              <View style={styles.timeDisplay}>
                <View style={styles.timeRow}>
                  <TextInput
                    style={styles.timeInput}
                    value={hours.toString().padStart(2, "0")}
                    onChangeText={(value) => handleTimeChange("hours", value)}
                    editable={!isRunning}
                    keyboardType="number-pad"
                    maxLength={2}
                    selectTextOnFocus
                  />
                  <Text style={styles.timeSeparator}>:</Text>
                  <TextInput
                    style={styles.timeInput}
                    value={minutes.toString().padStart(2, "0")}
                    onChangeText={(value) => handleTimeChange("minutes", value)}
                    editable={!isRunning}
                    keyboardType="number-pad"
                    maxLength={2}
                    selectTextOnFocus
                  />
                  <Text style={styles.timeSeparator}>:</Text>
                  <TextInput
                    style={styles.timeInput}
                    value={seconds.toString().padStart(2, "0")}
                    onChangeText={(value) => handleTimeChange("seconds", value)}
                    editable={!isRunning}
                    keyboardType="number-pad"
                    maxLength={2}
                    selectTextOnFocus
                  />
                </View>
                {!isRunning && totalSeconds === 0 && (
                  <Text style={styles.hint}>Set your timer</Text>
                )}
              </View>
            </View>
          </View>
        )}

        {isRunning && (
          <View style={styles.progressCard}>
            <View style={styles.progressContainer}>
              <Svg width={circleSize} height={circleSize} style={styles.svg}>
                <Circle
                  cx={circleSize / 2}
                  cy={circleSize / 2}
                  r={circleRadius}
                  stroke="none"
                  fill="rgba(255, 255, 255, 0.95)"
                />
                <Circle
                  cx={circleSize / 2}
                  cy={circleSize / 2}
                  r={circleRadius}
                  stroke="rgba(16, 2, 62, 0.3)"
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  rotation="-90"
                  origin={`${circleSize / 2}, ${circleSize / 2}`}
                />
              </Svg>

              {/* Time display inside the circle when running */}
              <View style={styles.timeDisplay}>
                <View style={styles.timeRow}>
                  <Text style={styles.timeText}>
                    {hours.toString().padStart(2, "0")}
                  </Text>
                  <Text style={styles.timeSeparator}>:</Text>
                  <Text style={styles.timeText}>
                    {minutes.toString().padStart(2, "0")}
                  </Text>
                  <Text style={styles.timeSeparator}>:</Text>
                  <Text style={styles.timeText}>
                    {seconds.toString().padStart(2, "0")}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}
        {isFinished && (
          <Animated.View
            style={[
              styles.progressCard,
              {
                transform: [{ scale: pulseAnim }, { translateX: shakeAnim }],
              },
            ]}
          >
            <Text style={styles.finishedText}>TIME'S UP! ⏱️⏱️⏱️</Text>
          </Animated.View>
        )}

        <View style={styles.controlsContainer}>
          <TouchableOpacity
            style={[
              styles.startButton,
              totalSeconds === 0 && styles.disabledButton,
            ]}
            onPress={handleStart}
            disabled={totalSeconds === 0}
            activeOpacity={0.7}
          >
            <Text style={styles.startButtonText}>
              {isRunning ? "⏸ Pause" : "▶ Start"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleReset}
            activeOpacity={0.7}
          >
            <Text style={styles.resetButtonText}>↻</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ImageBackground>
  );
}
