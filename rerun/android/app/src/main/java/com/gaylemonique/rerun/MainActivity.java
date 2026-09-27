package com.gaylemonique.rerun;

import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.animation.PathInterpolator;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    // The app loads a remote URL, so the WebView is blank until the first page paints.
    // Hold the splash until then, with a cap so a dead network never traps the user on it.
    private static final long MAX_SPLASH_MS = 8000;
    private static final long EXIT_MS = 320;
    // Length of the tile animation in drawable-v31/splash_icon.xml (windowSplashScreenAnimationDuration).
    // Only Android 12+ animates the icon, so older versions skip the wait.
    private static final long ICON_ANIMATION_MS = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? 1510 : 0;

    // The page paints behind the splash, so its entrance animations have already finished by the
    // time the splash leaves. Replay the finished ones as the splash fades out.
    private static final String REPLAY_ENTRANCE_JS =
        "document.getAnimations().forEach(function (a) {" +
        "  if (a.playState === 'finished') { a.cancel(); a.play(); }" +
        "});";

    private volatile boolean pageVisible = false;
    private final long splashShownAt = SystemClock.uptimeMillis();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        splash.setKeepOnScreenCondition(
            () -> !pageVisible || SystemClock.uptimeMillis() - splashShownAt < ICON_ANIMATION_MS
        );
        splash.setOnExitAnimationListener(provider -> {
            if (getBridge() != null) {
                getBridge().getWebView().evaluateJavascript(REPLAY_ENTRANCE_JS, null);
            }
            View view = provider.getView();
            view
                .animate()
                .alpha(0f)
                .scaleX(1.06f)
                .scaleY(1.06f)
                .setDuration(EXIT_MS)
                .setInterpolator(new PathInterpolator(0.22f, 1f, 0.36f, 1f))
                .withEndAction(provider::remove)
                .start();
        });

        bridgeBuilder.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    pageVisible = true;
                }

                @Override
                public void onReceivedError(WebView webView) {
                    pageVisible = true;
                }
            }
        );
        new Handler(Looper.getMainLooper()).postDelayed(() -> pageVisible = true, MAX_SPLASH_MS);

        super.onCreate(savedInstanceState);
    }
}
