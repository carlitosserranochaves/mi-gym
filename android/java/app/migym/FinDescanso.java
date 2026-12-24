package app.migym;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class FinDescanso extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Avisos.terminado(c, i.getStringExtra("texto")); }
}
