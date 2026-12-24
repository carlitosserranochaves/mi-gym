package app.migym;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class FinDescanso extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if ("reponer".equals(i.getAction())) Avisos.publicar(c, i.getLongExtra("fin", 0), i.getStringExtra("titulo"), i.getStringExtra("texto"));
        else Avisos.terminado(c, i.getStringExtra("texto"));
    }
}
