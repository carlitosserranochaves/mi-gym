package app.migym;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Las dos notificaciones del descanso: la cuenta regresiva y el "¡Dale!" del final. */
final class Avisos {
    static final int CUENTA = 1, FIN = 2;

    private static NotificationManager gestor(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        NotificationChannel cuenta = new NotificationChannel("cuenta", "Cuenta del descanso", NotificationManager.IMPORTANCE_LOW);
        cuenta.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel fin = new NotificationChannel("fin", "Fin del descanso", NotificationManager.IMPORTANCE_HIGH);
        fin.enableVibration(true);
        fin.setVibrationPattern(new long[]{0, 300, 120, 300, 120, 500});
        fin.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        n.createNotificationChannel(cuenta);
        n.createNotificationChannel(fin);
        return n;
    }

    private static PendingIntent abrir(Context c) {
        Intent i = new Intent(c, Principal.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static PendingIntent alarma(Context c, String texto) {
        Intent i = new Intent(c, FinDescanso.class).putExtra("texto", texto);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void contar(Context c, long fin, String titulo, String texto) {
        long falta = fin - System.currentTimeMillis();
        if (falta <= 0) return;
        gestor(c).cancel(FIN);
        publicar(c, fin, titulo, texto);
        AlarmManager a = c.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms())
            a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fin, alarma(c, texto));
        else
            a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fin, alarma(c, texto));
    }

    /** Android 14 deja deslizar hasta las notificaciones fijas: si la quitas antes de tiempo, vuelve a salir. */
    static void publicar(Context c, long fin, String titulo, String texto) {
        long falta = fin - System.currentTimeMillis();
        if (falta <= 500) return;
        Intent quitada = new Intent(c, FinDescanso.class).setAction("reponer")
                .putExtra("fin", fin).putExtra("titulo", titulo).putExtra("texto", texto);
        gestor(c).notify(CUENTA, new Notification.Builder(c, "cuenta")
                .setDeleteIntent(PendingIntent.getBroadcast(c, 0, quitada, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
                .setSmallIcon(R.drawable.ic_pesa).setContentTitle(titulo).setContentText(texto)
                .setWhen(fin).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
                .setOngoing(true).setOnlyAlertOnce(true).setTimeoutAfter(falta)
                .setCategory(Notification.CATEGORY_STOPWATCH).setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(abrir(c)).build());
    }

    static void cancelar(Context c) {
        c.getSystemService(AlarmManager.class).cancel(alarma(c, ""));
        gestor(c).cancel(CUENTA);
    }

    static void terminado(Context c, String texto) {
        NotificationManager n = gestor(c);
        n.cancel(CUENTA);
        // Con la app a la vista ya pita ella.
        if (Principal.aLaVista) return;
        n.notify(FIN, new Notification.Builder(c, "fin")
                .setSmallIcon(R.drawable.ic_pesa).setContentTitle("¡Dale! Se acabó el descanso").setContentText(texto)
                .setAutoCancel(true).setTimeoutAfter(120000)
                .setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(abrir(c)).build());
    }

    static void quitarFin(Context c) { gestor(c).cancel(FIN); }
}
