package co.dulcinea.demo.carta3;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import java.io.IOException;
import java.io.ByteArrayInputStream;

/** El punto de entrada se genera antes de compilar. */
public final class Dulcinea extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/assets/index.html";
    private static final int PICK_PHOTO = 16;
    private ValueCallback<Uri[]> pending;
    private WebView page;

    private boolean allowed(Uri u) {
        return "https".equals(u.getScheme()) && "appassets.androidplatform.net".equals(u.getAuthority())
            && "/assets/index.html".equals(u.getPath());
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        page.setBackgroundColor(Color.rgb(22,6,16));
        setContentView(page);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            page.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
            page.requestApplyInsets();
        }
        WebSettings prefs = page.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setMediaPlaybackRequiresUserGesture(false); // Radio se inicia desde el monograma.
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (allowed(u)) return false;
                if (!"https".equals(u.getScheme()) || u.getUserInfo()!=null || u.getHost()==null) return true;
                if (!request.isForMainFrame()) return !("open.spotify.com".equals(u.getAuthority()) && u.getPath()!=null && u.getPath().startsWith("/embed/"));
                if ("wa.me".equals(u.getHost()) || "open.spotify.com".equals(u.getHost())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); return true; }
                    catch (android.content.ActivityNotFoundException ignored) { return false; }
                }
                return false;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!"appassets.androidplatform.net".equals(url.getHost())) return null;
                if (allowed(url)) {
                    try { return new WebResourceResponse("text/html", "UTF-8",
                                    getAssets().open("index.html")); }
                    catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    java.util.Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        page.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb,
                                                       FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = cb;
                Intent photo = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                try { startActivityForResult(photo, PICK_PHOTO); }
                catch (android.content.ActivityNotFoundException e) {
                    pending = null; cb.onReceiveValue(null);
                }
                return true;
            }
        });
        page.loadUrl(HOME);
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code,result,data);
        if (code != PICK_PHOTO || pending == null) return;
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        Uri[] value = null;
        if (uri != null && "content".equals(uri.getScheme())) {
            try {
                String type = getContentResolver().getType(uri);
                if (type != null && type.startsWith("image/")) value = new Uri[] {uri};
            } catch (SecurityException ignored) {}
        }
        ValueCallback<Uri[]> completion = pending;
        pending = null; completion.onReceiveValue(value);
    }
    @Override public void onBackPressed() {
        if (page.canGoBack()) page.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (pending != null) { pending.onReceiveValue(null); pending = null; }
        if (page != null) page.destroy();
        super.onDestroy();
    }
}
