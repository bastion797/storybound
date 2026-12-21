package app.storybound;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Littlespring (a separate app) sends its daily "Share with Storybound" note here. We only keep the latest note;
 *  the page reads it through LinkPlugin and decides what to do with it (and only if the link is on in Settings). */
public class LinkReceiver extends BroadcastReceiver {
    public static final String ACTION = "app.storybound.LITTLESPRING_NOTE";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || !ACTION.equals(intent.getAction())) return;
        String note = intent.getStringExtra("note");
        if (note == null || note.length() > 50000 || !note.startsWith("{")) return;
        ctx.getSharedPreferences("sb_link", Context.MODE_PRIVATE).edit()
            .putString("note", note).putLong("at", System.currentTimeMillis()).apply();
        LinkPlugin.poke();
    }
}
