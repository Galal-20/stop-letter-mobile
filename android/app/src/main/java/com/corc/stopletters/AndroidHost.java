package com.corc.stopletters;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The three things the page cannot do inside a WebView: print, save a file and
 * open a file. A WebView has no browser around it, so window.print() is a silent
 * no-op and a download link has no download manager to land in.
 *
 * The page calls this object as window.AndroidHost. It is deliberately tiny and
 * only reachable from the app's own page: it can print the page it belongs to
 * and write a file the user then chooses a destination for.
 */
public class AndroidHost {

    private static final String PRINT_FAILED = "\u062a\u0639\u0630\u0631 \u0641\u062a\u062d \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u0637\u0628\u0627\u0639\u0629";
    private static final String SAVE_FAILED = "\u062a\u0639\u0630\u0631 \u062d\u0641\u0638 \u0627\u0644\u0645\u0644\u0641";
    private static final String PREPARE_FAILED = "\u062a\u0639\u0630\u0631 \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u0644\u0641";
    private static final String SAVE_TITLE = "\u062d\u0641\u0638 \u0627\u0644\u0645\u0644\u0641";

    private final Activity activity;
    private final WebView webView;

    AndroidHost(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    /** Opens Android's print dialog for the current page, which offers "Save as PDF" too. */
    @JavascriptInterface
    public void printPage(final String jobName) {
        final String name = jobName == null || jobName.trim().isEmpty() ? "letter" : jobName.trim();
        activity.runOnUiThread(() -> {
            try {
                PrintManager manager = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(name);
                PrintAttributes attributes = new PrintAttributes.Builder()
                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                    .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                    .build();
                manager.print(name, adapter, attributes);
            } catch (Exception error) {
                toast(PRINT_FAILED);
            }
        });
    }

    /** Writes the file and lets the user choose where it goes. */
    @JavascriptInterface
    public void saveFile(String fileName, String mimeType, String base64) {
        File file = write(fileName, base64);
        if (file == null) return;
        share(file, mimeType);
    }

    /** Writes several files and hands them to one destination together. */
    @JavascriptInterface
    public void saveFiles(String json) {
        try {
            JSONArray items = new JSONArray(json == null ? "[]" : json);
            final ArrayList<Uri> uris = new ArrayList<>();
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item == null) continue;
                File file = write(item.optString("name"), item.optString("data"));
                if (file != null) uris.add(uriFor(file));
            }
            if (uris.isEmpty()) return;
            activity.runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_SEND_MULTIPLE);
                    intent.setType("*/*");
                    intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    activity.startActivity(Intent.createChooser(intent, SAVE_TITLE));
                } catch (Exception error) {
                    toast(SAVE_FAILED);
                }
            });
        } catch (Exception error) {
            toast(SAVE_FAILED);
        }
    }

    /** Writes the file and hands it to the viewer app for its type. */
    @JavascriptInterface
    public void openFile(String fileName, String mimeType, String base64) {
        File file = write(fileName, base64);
        if (file == null) return;
        final String type = mimeType == null || mimeType.trim().isEmpty() ? "*/*" : mimeType.trim();
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(uriFor(file), type);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                activity.startActivity(intent);
            } catch (Exception error) {
                share(file, type);
            }
        });
    }

    private void share(File file, String mimeType) {
        final String type = mimeType == null || mimeType.trim().isEmpty() ? "*/*" : mimeType.trim();
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Intent.ACTION_SEND);
                intent.setType(type);
                intent.putExtra(Intent.EXTRA_STREAM, uriFor(file));
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                activity.startActivity(Intent.createChooser(intent, SAVE_TITLE));
            } catch (Exception error) {
                toast(SAVE_FAILED);
            }
        });
    }

    private Uri uriFor(File file) {
        return FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", file);
    }

    private File write(String fileName, String base64) {
        try {
            File dir = new File(activity.getCacheDir(), "shared");
            if (!dir.isDirectory() && !dir.mkdirs()) {
                toast(PREPARE_FAILED);
                return null;
            }
            File file = new File(dir, safeName(fileName));
            byte[] bytes = Base64.decode(base64 == null ? "" : base64, Base64.DEFAULT);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(bytes);
            }
            return file;
        } catch (Exception error) {
            toast(PREPARE_FAILED);
            return null;
        }
    }

    /** Keeps a hostile or empty name from escaping the folder or breaking the write. */
    private static String safeName(String fileName) {
        String name = fileName == null ? "" : fileName.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (name.isEmpty() || name.equals(".") || name.equals("..")) name = "file";
        if (name.length() > 96) {
            int dot = name.lastIndexOf('.');
            String extension = dot > 0 && name.length() - dot <= 12 ? name.substring(dot) : "";
            name = name.substring(0, 96 - extension.length()) + extension;
        }
        return name;
    }

    private void toast(final String message) {
        activity.runOnUiThread(() -> Toast.makeText(activity, message, Toast.LENGTH_LONG).show());
    }
}
