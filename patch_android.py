"""
Patches the generated Capacitor Android project:
1. Adds offline native Android TextToSpeech bridge (window.AndroidTTS) for en-US & bn-BD.
2. Enables smooth WebGL hardware acceleration, portrait lock, and Android 11+ TTS visibility.
"""
import os

MAIN_ACT = "android/app/src/main/java/com/babyceo/city3d/MainActivity.java"
MANIFEST = "android/app/src/main/AndroidManifest.xml"

JAVA_CODE = """package com.babyceo.city3d;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private TextToSpeech tts;
    private boolean ttsReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
            }
        });
    }

    @Override
    public void onStart() {
        super.onStart();
        if (this.getBridge() != null && this.getBridge().getWebView() != null) {
            WebView wv = this.getBridge().getWebView();
            wv.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            wv.getSettings().setMediaPlaybackRequiresUserGesture(false);
            wv.addJavascriptInterface(new TtsBridge(), "AndroidTTS");
        }
    }

    @Override
    public void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }

    private class TtsBridge {
        @JavascriptInterface
        public void speak(final String text, final String langTag) {
            if (!ttsReady || tts == null || text == null || text.isEmpty()) return;
            runOnUiThread(() -> {
                try {
                    String tag = (langTag != null && !langTag.isEmpty()) ? langTag : "en-US";
                    Locale loc = Locale.forLanguageTag(tag);
                    int res = tts.setLanguage(loc);
                    if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                        if (tag.startsWith("bn")) {
                            tts.setLanguage(Locale.forLanguageTag("bn-IN"));
                        } else {
                            tts.setLanguage(Locale.US);
                        }
                    }
                    tts.setSpeechRate(tag.startsWith("bn") ? 0.90f : 0.96f);
                    tts.setPitch(1.08f);
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "baby_ceo_3d_utterance");
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void stop() {
            if (tts != null) {
                runOnUiThread(() -> tts.stop());
            }
        }
    }
}
"""

os.makedirs(os.path.dirname(MAIN_ACT), exist_ok=True)
with open(MAIN_ACT, "w", encoding="utf-8", newline="\n") as f:
    f.write(JAVA_CODE)
print("Patched MainActivity.java with native AndroidTTS & WebGL hardware acceleration.")

if os.path.exists(MANIFEST):
    with open(MANIFEST, "r", encoding="utf-8") as f:
        xml = f.read()
    if 'android:hardwareAccelerated' not in xml:
        xml = xml.replace('<application', '<application\n        android:hardwareAccelerated="true"')
    if 'android:screenOrientation' not in xml:
        xml = xml.replace(
            'android:name=".MainActivity"',
            'android:name=".MainActivity"\n            android:screenOrientation="portrait"'
        )
    if 'TTS_SERVICE' not in xml:
        queries_block = """    <queries>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
    </queries>
</manifest>"""
        xml = xml.replace("</manifest>", queries_block)
    with open(MANIFEST, "w", encoding="utf-8", newline="\n") as f:
        f.write(xml)
    print("Patched AndroidManifest.xml with hardwareAccelerated, portrait lock & TTS visibility.")
