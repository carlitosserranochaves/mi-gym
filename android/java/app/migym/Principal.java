package app.migym;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** La app es la misma página, guardada dentro del APK, más las notificaciones. */
public class Principal extends Activity {
    // Dirección reservada para archivos que van dentro de una app; no sale a internet.
    private static final String CASA = "appassets.androidplatform.net";
    static boolean aLaVista;
    private WebView web;
    private ValueCallback<Uri[]> archivo;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        web.addJavascriptInterface(new Puente(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!CASA.equals(u.getHost())) return null;
                String ruta = u.getPath().substring(1);
                if (ruta.length() == 0) ruta = "index.html";
                try {
                    return new WebResourceResponse(tipo(ruta), "utf-8", getAssets().open("www/" + ruta));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "No encontrado", null, new ByteArrayInputStream(new byte[0]));
                }
            }
            // Cualquier otro enlace se abre en el navegador, nunca dentro de la app.
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (CASA.equals(r.getUrl().getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (archivo != null) archivo.onReceiveValue(null);
                archivo = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, 1); } catch (ActivityNotFoundException e) { archivo = null; return false; }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + CASA + "/index.html");
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 2);
    }

    private static String tipo(String r) {
        if (r.endsWith(".html")) return "text/html";
        if (r.endsWith(".js")) return "text/javascript";
        if (r.endsWith(".css")) return "text/css";
        if (r.endsWith(".png")) return "image/png";
        if (r.endsWith(".webp")) return "image/webp";
        if (r.endsWith(".woff2")) return "font/woff2";
        return "text/plain";
    }

    @Override protected void onResume() { super.onResume(); aLaVista = true; Avisos.quitarFin(this); }
    @Override protected void onPause() { aLaVista = false; super.onPause(); }

    @Override protected void onActivityResult(int codigo, int resultado, Intent datos) {
        if (codigo != 1 || archivo == null) return;
        archivo.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, datos));
        archivo = null;
    }

    // Atrás: cierra la ventana abierta, vuelve a Entreno y por último sale sin cerrar la app.
    @Override public void onBackPressed() {
        web.evaluateJavascript("atras()", new ValueCallback<String>() {
            @Override public void onReceiveValue(String r) { if (!"true".equals(r)) moveTaskToBack(true); }
        });
    }

    private class Puente {
        @JavascriptInterface public void descanso(String fin, String titulo, String texto) {
            try { Avisos.contar(getApplicationContext(), Long.parseLong(fin), titulo, texto); } catch (NumberFormatException e) { }
        }
        @JavascriptInterface public void cancelar() { Avisos.cancelar(getApplicationContext()); }
        @JavascriptInterface public void copiar(String t) {
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Mi gym", t));
        }
        @JavascriptInterface public void pantalla(final boolean encendida) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (encendida) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }
        @JavascriptInterface public void color(final String c) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { getWindow().setStatusBarColor(Color.parseColor(c)); } catch (IllegalArgumentException e) { }
                }
            });
        }
    }
}
