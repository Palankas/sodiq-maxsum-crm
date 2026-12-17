package uz.sodiqmaxsum.sm_v39;
import android.app.*;
import android.content.*;
public class Reminder extends BroadcastReceiver {
 public void onReceive(Context ctx,Intent i){
  NotificationManager n=ctx.getSystemService(NotificationManager.class);
  n.createNotificationChannel(new NotificationChannel("visits","Qabullar",NotificationManager.IMPORTANCE_HIGH));
  PendingIntent open=PendingIntent.getActivity(ctx,0,new Intent(ctx,MainActivity.class),PendingIntent.FLAG_IMMUTABLE);
  Notification msg=new Notification.Builder(ctx,"visits").setSmallIcon(android.R.drawable.ic_popup_reminder)
   .setContentTitle("Sodiq Maxsum").setContentText("Qabul vaqti yaqinlashdi").setContentIntent(open).setAutoCancel(true).build();
  if(n.areNotificationsEnabled())n.notify(i.getIntExtra("key",0),msg);
 }
}
