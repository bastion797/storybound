package app.storybound;

import android.content.Context;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JS: Capacitor.nativePromise('SBLink', 'read') -> { note: "<json>" | null, at: ms }. */
@CapacitorPlugin(name = "SBLink")
public class LinkPlugin extends Plugin {
    private static volatile LinkPlugin self;

    @Override
    public void load() { self = this; }

    /** a new note arrived while the app is open: tell the page to look */
    static void poke() {
        LinkPlugin p = self;
        if (p == null) return;
        try {
            p.getBridge().getWebView().post(() -> p.getBridge().getWebView().evaluateJavascript("window.checkLink&&checkLink()", null));
        } catch (Exception ignored) {}
    }

    @PluginMethod
    public void read(PluginCall call) {
        android.content.SharedPreferences sp = getContext().getSharedPreferences("sb_link", Context.MODE_PRIVATE);
        JSObject r = new JSObject();
        r.put("note", sp.getString("note", null));
        r.put("at", sp.getLong("at", 0));
        call.resolve(r);
    }
}
