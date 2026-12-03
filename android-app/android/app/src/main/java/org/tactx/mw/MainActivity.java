package org.tactx.mw;

import android.app.DownloadManager;
import android.content.ContentValues;
import android.net.Uri;
import android.print.PrintManager;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.widget.Toast;

import com.getcapacitor.BridgeActivity;

import org.json.JSONObject;

import java.io.OutputStream;

/**
 * Activité principale : le site TACTX MW (embarqué, avec son serveur local) tourne dans la WebView de Capacitor.
 * Ce code ajoute seulement l'enregistrement des fichiers téléchargés (PDF de carte, KMZ Garmin/ATAK, GPX, export du compte),
 * que la WebView ne sait pas faire seule : ils sont déposés dans le dossier « Téléchargements » du téléphone.
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Android 15 dessine l'application sous la barre d'état et l'encoche caméra : on décale le contenu juste en dessous (et au-dessus de la barre de navigation)
        getWindow().getDecorView().setBackgroundColor(0xFF151819);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(false);
        View root = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets i = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        WebView web = getBridge().getWebView();
        web.addJavascriptInterface(new Saver(), "TactxAndroid");
        web.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            String name = clean(URLUtil.guessFileName(url, contentDisposition, mimeType));
            String mime = (mimeType == null || mimeType.isEmpty()) ? "application/octet-stream" : mimeType;
            if (url.startsWith("blob:") || url.startsWith("data:") || url.startsWith("https://localhost")) {
                // fichier fabriqué par la page ou par le serveur local embarqué (service worker) : on le relit dans la page puis on le confie à Saver
                String js = "(async()=>{try{const r=await fetch(" + JSONObject.quote(url) + ");const b=await r.blob();"
                        + "const f=new FileReader();f.onloadend=()=>TactxAndroid.save(String(f.result).split(',')[1]||''," + JSONObject.quote(name) + "," + JSONObject.quote(mime) + ");"
                        + "f.readAsDataURL(b);}catch(e){TactxAndroid.fail(String(e));}})();";
                web.evaluateJavascript(js, null);
            } else {
                try {
                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    String cookie = CookieManager.getInstance().getCookie(url);
                    if (cookie != null) req.addRequestHeader("Cookie", cookie);
                    if (userAgent != null) req.addRequestHeader("User-Agent", userAgent);
                    req.setMimeType(mime);
                    req.setTitle(name);
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
                    ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(req);
                    toast(getString(R.string.dl_started, name));
                } catch (Exception e) {
                    toast(getString(R.string.dl_failed, String.valueOf(e.getMessage())));
                }
            }
        });
    }

    private static String clean(String name) {
        String n = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return n.isEmpty() ? "tactx-fichier" : n;
    }

    private void toast(final String msg) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show());
    }

    /** Pont JavaScript : appelé par la page, sur un fil d'arrière-plan. */
    public class Saver {
        @JavascriptInterface
        public void save(String base64, String name, String mime) {
            try {
                byte[] data = Base64.decode(base64, Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, clean(name));
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new IllegalStateException("MediaStore");
                try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                    if (out == null) throw new IllegalStateException("flux");
                    out.write(data);
                }
                toast(getString(R.string.dl_saved, clean(name)));
            } catch (Exception e) {
                toast(getString(R.string.dl_failed, String.valueOf(e.getMessage())));
            }
        }

        /** window.print() n'existe pas dans la WebView : on passe par le gestionnaire d'impression d'Android (PDF, imprimante). */
        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> {
                WebView w = getBridge().getWebView();
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                pm.print("TACTX MW", w.createPrintDocumentAdapter("TACTX MW"), null);
            });
        }

        @JavascriptInterface
        public void fail(String message) {
            toast(getString(R.string.dl_failed, message));
        }
    }
}
