package com.cet6.vocabulary;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "MainActivity";
    private ESpeakTts eSpeakTts;
    private LocalTtsPlayer localTts;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        localTts = new LocalTtsPlayer(this);
        eSpeakTts = new ESpeakTts(this);
        eSpeakTts.initAsync();
        registerTtsInterfaceWhenReady();
    }

    private boolean ttsInterfaceRegistered = false;

    private void registerTtsInterfaceWhenReady() {
        try {
            WebView wv = getBridge() != null ? getBridge().getWebView() : null;
            if (wv == null) {
                Log.w(TAG, "WebView not ready, retrying in 300ms");
                mainHandler.postDelayed(this::registerTtsInterfaceWhenReady, 300);
                return;
            }
            if (!ttsInterfaceRegistered) {
                wv.addJavascriptInterface(new TtsJsBridge(eSpeakTts, localTts), "AndroidTts");
                ttsInterfaceRegistered = true;
                Log.i(TAG, "AndroidTts JS interface registered");
            }
        } catch (Throwable t) {
            Log.e(TAG, "registerTtsInterface failed", t);
            mainHandler.postDelayed(this::registerTtsInterfaceWhenReady, 500);
        }
    }

    public static class TtsJsBridge {
        private final ESpeakTts espeak;
        private final LocalTtsPlayer local;
        public TtsJsBridge(ESpeakTts espeak, LocalTtsPlayer local) {
            this.espeak = espeak; this.local = local;
        }

        @JavascriptInterface
        public void speak(String text) {
            try {
                if (espeak != null && espeak.isReady()) { espeak.speak(text); return; }
            } catch (Throwable ignored) {}
            try { if (local != null) local.speak(text); } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void stop() {
            try { if (espeak != null) espeak.destroy(); } catch (Throwable ignored) {}
            try { if (local != null) local.stop(); } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public boolean isReady() { return espeak != null && espeak.isReady(); }

        @JavascriptInterface
        public String getStatus() {
            if (espeak == null) return "no_engine";
            if (espeak.isReady()) return "ready";
            if (espeak.isInitFailed()) return "failed";
            return "loading";
        }

        @JavascriptInterface
        public String getInfo() { return espeak == null ? "null" : espeak.getInfo(); }

        @JavascriptInterface
        public void speakLocal(String word) {
            try { if (local != null) local.speak(word); } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void setVoice(String voiceName) {
            try { if (espeak != null) espeak.setVoice(voiceName); } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void setRate(int rate) {
            try { if (espeak != null) espeak.setRate(rate); } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public int getPhonCount() {
            try { return local == null ? 0 : local.getPhonCount(); } catch (Throwable t) { return 0; }
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
            int code = event.getKeyCode();
            String keyName = null;
            switch (code) {
                case KeyEvent.KEYCODE_PAGE_UP:
                case KeyEvent.KEYCODE_DPAD_UP:
                case KeyEvent.KEYCODE_DPAD_LEFT:
                    keyName = "PREV"; break;
                case KeyEvent.KEYCODE_PAGE_DOWN:
                case KeyEvent.KEYCODE_DPAD_DOWN:
                case KeyEvent.KEYCODE_DPAD_RIGHT:
                    keyName = "NEXT"; break;
                case KeyEvent.KEYCODE_DPAD_CENTER:
                case KeyEvent.KEYCODE_ENTER:
                    keyName = "CONFIRM"; break;
                case KeyEvent.KEYCODE_BACK:
                    keyName = "BACK"; break;
            }
            if (keyName != null && getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(
                    "window.__handleEinkKey && window.__handleEinkKey('" + keyName + "');", null);
            }
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public void onDestroy() {
        try { if (eSpeakTts != null) eSpeakTts.destroy(); } catch (Throwable ignored) {}
        try { if (localTts != null) localTts.destroy(); } catch (Throwable ignored) {}
        super.onDestroy();
    }
}
