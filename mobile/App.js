import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { prepareWebApp } from './webApp';

const BACK_SCRIPT = `(function () {
  var overlay = document.getElementById('overlay');
  if (overlay && !overlay.classList.contains('hidden')) {
    var next = document.getElementById('ovNext');
    if (next) next.click();
    else overlay.className = 'overlay hidden';
    return;
  }
  var screen = document.body.dataset.screen;
  if (screen === 'home') return;
  if (screen === 'unit') {
    var back = document.getElementById('uBack');
    if (back) back.click();
    else go('home');
    return;
  }
  var close = document.getElementById('lClose');
  if (close) close.click();
  else go(typeof _unitId !== 'undefined' && _unitId ? 'unit' : 'home');
})(); true;`;

export default function App() {
  const webViewRef = useRef(null);
  const webLoadedRef = useRef(false);
  const [webUri, setWebUri] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    prepareWebApp()
      .then((uri) => {
        if (active) setWebUri(uri);
      })
      .catch((cause) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : String(cause));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (!webLoadedRef.current || !webViewRef.current) return false;
        webViewRef.current.injectJavaScript(BACK_SCRIPT);
        return true;
      },
    );

    return () => subscription.remove();
  }, []);

  function retry() {
    setError(null);
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'right', 'bottom', 'left']}>
        <StatusBar style="dark" backgroundColor="#f7f9fa" />
        {webUri && !error ? (
          <WebView
            key={attempt}
            ref={webViewRef}
            source={{ uri: webUri }}
            style={styles.webView}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            allowFileAccessFromFileURLs
            allowingReadAccessToURL={webUri.slice(0, webUri.lastIndexOf('/') + 1)}
            onLoadStart={() => {
              webLoadedRef.current = false;
              setLoading(true);
            }}
            onLoadEnd={() => {
              webLoadedRef.current = true;
              setLoading(false);
            }}
            onError={(event) => {
              webLoadedRef.current = false;
              setError(event.nativeEvent.description || 'Uygulama içeriği açılamadı.');
              setLoading(false);
            }}
            onShouldStartLoadWithRequest={({ url }) => url.startsWith('file://')}
          />
        ) : null}
        {loading && !error ? (
          <View style={styles.status} pointerEvents="none">
            <ActivityIndicator size="large" color="#58cc02" />
            <Text style={styles.statusText}>Lupos hazırlanıyor…</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.error}>
            <Text style={styles.errorTitle}>Uygulama açılamadı</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
              <Text style={styles.retryText}>Yeniden dene</Text>
            </Pressable>
          </View>
        ) : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f9fa',
  },
  webView: {
    flex: 1,
    backgroundColor: '#f7f9fa',
  },
  status: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#f7f9fa',
  },
  statusText: {
    color: '#3c3c3c',
    fontSize: 15,
    fontWeight: '700',
  },
  error: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: '#f7f9fa',
  },
  errorTitle: {
    color: '#3c3c3c',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorMessage: {
    marginTop: 10,
    color: '#6f6f6f',
    fontSize: 14,
    textAlign: 'center',
  },
  retry: {
    marginTop: 20,
    borderRadius: 12,
    backgroundColor: '#58cc02',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  retryText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
});
