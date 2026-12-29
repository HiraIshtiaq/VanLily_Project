import { Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { Colors } from "../constants/design";
import { MAP_HTML } from "../lib/mapHtml";

const SOURCE = { html: MAP_HTML };

const USER_AGENT = "VanLily/1.0 (com.hiraishtiaq.vanlily)";
const LOAD_TIMEOUT_MS = 20000;

export default function VanMap({ markers, frameKey = "", onPress, style }) {
  const webRef = useRef(null);
  const [status, setStatus] = useState("loading");

  const payload = JSON.stringify(markers);

  useEffect(() => {
    if (status !== "ready") return;
    webRef.current?.injectJavaScript(
      `window.setMarkers(${payload}, ${JSON.stringify(frameKey)}); true;`,
    );
  }, [status, payload, frameKey]);

  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus("failed"), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  function handleMessage(event) {
    let message;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (message.type === "ready") setStatus("ready");
    else if (message.type === "error") setStatus("failed");
    else if (message.type === "press") {
      onPress?.({
        latitude: message.latitude,
        longitude: message.longitude,
      });
    }
  }

  return (
    <View style={[styles.container, style]}>
      <Stack.Screen options={{ animation: "none" }} />
      {status === "failed" ? (
        <View style={styles.failed}>
          <Text style={styles.failedText}>
            The map could not load. Check your internet connection — everything
            else on this screen still works.
          </Text>
        </View>
      ) : (
        <WebView
          ref={webRef}
          source={SOURCE}
          style={styles.web}
          userAgent={USER_AGENT}
          onMessage={handleMessage}
          onError={() => setStatus("failed")}
          onRenderProcessGone={() => setStatus("failed")}
          setSupportMultipleWindows={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: Colors.surfaceAlt,
  },
  web: {
    flex: 1,
    opacity: 0.99,
    backgroundColor: Colors.surfaceAlt,
  },
  failed: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  failedText: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
});
