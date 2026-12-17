package uz.sodiqmaxsum.sm_v39;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.hardware.biometrics.BiometricPrompt;
import android.os.*;
import android.net.Uri;
import android.provider.MediaStore;
import androidx.core.content.FileProvider;
import java.io.*;
import java.util.*;
import io.flutter.embedding.android.FlutterActivity;
import io.flutter.embedding.engine.FlutterEngine;
import io.flutter.plugin.common.MethodChannel;
public class MainActivity extends FlutterActivity{
 private MethodChannel.Result capture, permission;
 private List<Number> times;
 private File photo;
 @Override public void configureFlutterEngine(FlutterEngine engine){
  super.configureFlutterEngine(engine);
  getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
  File dir=new File(getCacheDir(),"capture");dir.mkdirs();photo=new File(dir,"photo.jpg");
  if(capture==null)photo.delete();
  new MethodChannel(engine.getDartExecutor().getBinaryMessenger(),"sm/device").setMethodCallHandler((call,result)->{
   try{
    switch(call.method){
     case "auth":
      BiometricPrompt prompt=new BiometricPrompt.Builder(this).setTitle("Sodiq Maxsum")
       .setNegativeButton("Bekor qilish",getMainExecutor(),(dialog,which)->result.success(false)).build();
      prompt.authenticate(new CancellationSignal(),getMainExecutor(),new BiometricPrompt.AuthenticationCallback(){
       public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult auth){result.success(true);}
       public void onAuthenticationError(int code,CharSequence reason){result.success(false);}
      });break;
     case "camera":
      Intent camera=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
      Uri uri=FileProvider.getUriForFile(this,getPackageName()+".capture",photo);
      camera.putExtra(MediaStore.EXTRA_OUTPUT,uri);
      camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
      capture=result;startActivityForResult(camera,39);break;
     case "reminders":
      times=call.arguments();
      if(!times.isEmpty() && Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0){
       permission=result;requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},73);
      }else result.success(schedule());
      break;
     case "web":
      Uri u=Uri.parse((String)call.arguments);
      if(!"https".equals(u.getScheme()))throw new IllegalArgumentException();
      startActivity(new Intent(Intent.ACTION_VIEW,u));result.success(null);break;
     default:result.notImplemented();
    }
   }catch(Exception e){capture=null;result.error("device",e.getClass().getSimpleName(),null);}
  });
 }
 private boolean schedule(){
  AlarmManager alarms=getSystemService(AlarmManager.class);
  for(int i=0;i<50;i++){
   PendingIntent p=PendingIntent.getBroadcast(this,i,new Intent(this,Reminder.class).putExtra("key",i),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   alarms.cancel(p);
   if(i<times.size())alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,times.get(i).longValue(),p);
  }
  return times.isEmpty()||getSystemService(NotificationManager.class).areNotificationsEnabled();
 }
 @Override public void onRequestPermissionsResult(int code,String[] perms,int[] grants){
  super.onRequestPermissionsResult(code,perms,grants);
  if(code==73&&permission!=null){permission.success(grants.length>0&&grants[0]==0&&schedule());permission=null;}
 }
 @Override protected void onActivityResult(int request,int status,Intent data){
  super.onActivityResult(request,status,data);
  if(request!=39||capture==null)return;
  try{
   if(status!=RESULT_OK){capture.success(null);return;}
   BitmapFactory.Options opts=new BitmapFactory.Options();opts.inJustDecodeBounds=true;
   BitmapFactory.decodeFile(photo.getPath(),opts);
   opts.inSampleSize=1;while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>1600)opts.inSampleSize*=2;
   opts.inJustDecodeBounds=false;
   Bitmap b=BitmapFactory.decodeFile(photo.getPath(),opts);
   android.media.ExifInterface meta=new android.media.ExifInterface(photo.getPath());
   int o=meta.getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION,1);
   Matrix m=new Matrix();m.postRotate(o==6?90:o==8?270:o==3?180:0);
   if(o==2||o==4||o==5||o==7){m.postScale(-1,1);m.postRotate(o==4?180:o==5?270:o==7?90:0);}
   b=Bitmap.createBitmap(b,0,0,b.getWidth(),b.getHeight(),m,true);
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();
   b.compress(Bitmap.CompressFormat.JPEG,82,bytes);capture.success(bytes.toByteArray());
  }catch(Exception e){capture.error("image","JPEG",null);}finally{photo.delete();capture=null;}
 }
}
